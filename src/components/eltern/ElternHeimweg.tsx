'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, FileSignature, Hourglass, ShieldCheck, Undo2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  HEIMWEG_HINWEIS_MAX, WOCHENTAG_NAMEN, heimwegPruefen, heimwegwocheInWorten,
} from '@/lib/kita/heimweg'
import {
  ERKLAERUNG_NAME_MAX, aenderungenFuerEltern, eingereichtInWorten, erklaerungAusgang, erklaerungInWorten,
  heimwegWortlaut, sofortInWorten, statusInWorten,
  type ErklaerungFuerEltern, type HeimwegFuerEltern,
} from '@/lib/kita/erklaerung'

/**
 * §361 Der feste Heimweg im Elternbereich — sehen, erklären, zurückziehen.
 *
 * WORUM ES GEHT
 * Seit §356 können Sorgeberechtigte den festen Heimweg ERKLÄREN, seit §360
 * hat die Leitung ihre Seite dazu. Hier ist die Seite der Eltern. Bis hierher
 * stand unter dem Heimweg „ändern kann es nur die Einrichtung" — und für ein
 * Kind ohne festen Heimweg stand der Abschnitt gar nicht da.
 *
 * §1 ERST DIE WOCHE, DANN DIE UNTERSCHRIFT
 * Zwei Schritte. Im zweiten steht der Satz, unter den der Name kommt — BEVOR
 * der Name getippt ist, und die Woche lässt sich dort nicht mehr ändern. Wer
 * zurückgeht, findet Namen und Kennwort danach leer: Sie standen unter einem
 * anderen Satz.
 *
 * §2 DER SATZ KOMMT AUS DERSELBEN FUNKTION WIE BEIM SERVER
 * `heimwegWortlaut` — die Seite zeigt, was der Server zur Erklärung legt. Und
 * geprüft wird die Woche hier mit derselben Funktion wie dort
 * (`heimwegPruefen`): Was der Server abwiese, kommt nicht bis zur Unterschrift.
 *
 * §3 WAS SOFORT GILT, STEHT VOR DER UNTERSCHRIFT
 * Wo ein „geht allein" nicht mehr erklärt wird, entfällt es mit dem
 * Einreichen (`erklaerung.ts`, §3) — und kommt mit dem Zurückziehen nicht
 * wieder. Das steht im zweiten Schritt, Tag für Tag. Die Ankündigung ist
 * gegen die Akte gerechnet, wie die Seite sie zuletzt geladen hat; die
 * Bestätigung danach kommt aus der Antwort des Servers
 * (`eingereichtInWorten`).
 *
 * §4 EIN NEUER TAG HEISST ZUERST „WIRD ABGEHOLT"
 * Wer einen Tag anhakt und nichts weiter wählt, hat damit nicht erklärt, dass
 * sein Kind allein geht. In der Maske der Leitung steht dort „geht allein"
 * zuerst — sie trägt ab, was auf einem unterschriebenen Zettel steht. Hier
 * ist der Haken selbst die Erklärung.
 *
 * §5 WAS GETIPPT IST, BLEIBT
 * Die Seite lädt neu, wenn man in die App zurückkehrt. Das Formular füllt
 * sich davon nicht neu — nur der Vergleich im zweiten Schritt rechnet mit dem
 * neuen Stand. (Dass ein misslungenes Nachladen ein offenes Formular nicht
 * abräumt, steht in `MeineKinder`.)
 *
 * §6 KEINE ANTWORT IST NICHT „NICHT EINGEREICHT"
 * Bricht die Verbindung nach dem Absenden ab, kann die Erklärung angekommen
 * sein. Dann steht genau das da — und woran man es sieht. „NICHT eingereicht"
 * steht nur da, wo es feststeht: Der Browser meldet schon vor dem Absenden
 * „kein Netz", oder die Anfrage ist gar nicht erst hinausgegangen.
 */

type Zeile = { wochentag: number; um: string; art: string; hinweis?: string | null }

const zeitpunkt = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
const wann = (iso: string | null) => (iso ? zeitpunkt.format(new Date(iso)).replace(',', ' um') : '')
const tagname = (w: number) => WOCHENTAG_NAMEN[w - 1] ?? `Tag ${w}`

/** „Ihre Erklärung" oder „Die Erklärung von Maria Muster" — am Satzanfang. */
const wessen = (e: ErklaerungFuerEltern) =>
  e.vonMir ? 'Ihre Erklärung' : e.name ? `Die Erklärung von ${e.name}` : 'Die Erklärung eines anderen Zugangs'

/** Eine Woche als Liste — für das, was gilt, und für das, was erklärt ist, in derselben Form. */
function Wochenliste({ woche, marke }: { woche: Zeile[]; marke: string }) {
  return (
    <ul className="text-sm text-navy space-y-0.5" data-eltern={marke}>
      {woche.map(h => (
        <li key={h.wochentag} data-heimweg-tag={h.wochentag}>
          <span className="font-semibold">{tagname(h.wochentag)}:</span>{' '}
          {h.art === 'allein' ? `geht um ${h.um} allein` : `wird um ${h.um} abgeholt`}
          {h.hinweis && <span className="text-gray-500"> · {h.hinweis}</span>}
        </li>
      ))}
    </ul>
  )
}

// ── Der Abschnitt in der Karte des Kindes ───────────────────────────────────

export function Heimwegblock({ vorname, stand, ohneStand, arbeitet, onErklaeren, onZurueckziehen }: {
  vorname: string
  /** `null`: Die Erklärungen ließen sich nicht laden — dann steht nur, was gilt. */
  stand: HeimwegFuerEltern | null
  /** Der Heimweg aus der Kinderliste — für den Fall, dass `stand` fehlt. */
  ohneStand: Zeile[]
  arbeitet: boolean
  onErklaeren: () => void
  onZurueckziehen: (e: ErklaerungFuerEltern) => void
}) {
  if (!stand) {
    // Ohne die Erklärungen lässt sich nichts erklären und nichts zurückziehen.
    // Was gilt, steht trotzdem da — das ist der Teil, auf den sich die Gruppe verlässt.
    if (ohneStand.length === 0) return null
    return (
      <div className="border-t border-gray-100 px-4 py-3 space-y-1.5" data-eltern="heimweg">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fester Heimweg</p>
        <Wochenliste woche={ohneStand} marke="heimweg-gilt" />
        <p className="text-xs text-gray-500" data-eltern="heimweg-ohne-stand">
          So ist es in der Einrichtung eingetragen. Ob dazu eine Erklärung wartet, ließ sich gerade nicht laden —
          bitte laden Sie die Seite neu.
        </p>
      </div>
    )
  }

  const { offen, verlauf } = stand
  // Nur wenn nichts wartet: Dann ist die jüngste Erklärung die Antwort auf „was wurde aus meiner?".
  const letzte = offen ? null : verlauf[0] ?? null
  const frueher = letzte ? verlauf.slice(1) : verlauf

  return (
    <div className="border-t border-gray-100 px-4 py-3 space-y-2.5" data-eltern="heimweg">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fester Heimweg</p>
      {stand.heimweg.length > 0
        ? <Wochenliste woche={stand.heimweg} marke="heimweg-gilt" />
        : (
          <p className="text-sm text-navy" data-eltern="heimweg-leer">
            Es ist kein fester Heimweg eingetragen. {vorname} wird an die übergeben, die abholen dürfen.
          </p>
        )}
      <p className="text-xs text-gray-500">
        So gilt es in der Einrichtung. Ändern können Sie es mit einer Erklärung — sie gilt, sobald die Einrichtung sie
        übernommen hat.
      </p>

      {offen && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2" data-eltern="erklaerung-wartet"
          data-von-mir={offen.vonMir ? '1' : '0'}>
          <p className="text-sm font-semibold text-amber-900 flex items-start gap-2">
            <Hourglass size={15} className="shrink-0 mt-0.5" />
            <span>{wessen(offen)} vom {wann(offen.eingereichtAm)} wartet auf die Einrichtung.</span>
          </p>
          {offen.woche === null
            ? <p className="text-sm text-amber-900">Der Inhalt lässt sich nicht lesen. Bitte reichen Sie die Erklärung neu ein.</p>
            : offen.woche.length === 0
              ? <p className="text-sm text-amber-900" data-eltern="erklaert-leer">Erklärt ist: Es soll kein fester Heimweg mehr gelten.</p>
              : (
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-amber-900">Erklärt ist:</p>
                  <Wochenliste woche={offen.woche} marke="erklaert" />
                </div>
              )}
          {offen.sofortEntfallen.length > 0 && (
            <p className="text-sm text-amber-900" data-eltern="erklaerung-sofort">
              <strong>Schon jetzt gilt:</strong> {sofortInWorten(vorname, offen.sofortEntfallen)}
            </p>
          )}
          <p className="text-xs text-amber-900">
            {offen.sofortEntfallen.length > 0 ? 'Alles andere gilt' : 'Sie gilt'} erst mit der Übernahme. Bis dahin gilt, was oben steht.
          </p>
          {offen.wortlaut && (
            <details className="text-xs text-amber-900" data-eltern="erklaerung-wortlaut-zeigen">
              <summary className="cursor-pointer font-semibold py-1">Den unterschriebenen Satz anzeigen</summary>
              <p className="mt-1 bg-white border border-amber-200 rounded-lg px-2.5 py-2 text-navy">{offen.wortlaut}</p>
              <p className="mt-1">Unterschrieben mit dem Namen {offen.name ?? '—'} und dem Kennwort des Zugangs.</p>
            </details>
          )}
          {offen.vonMir
            ? (
              <div className="space-y-1">
                <button type="button" disabled={arbeitet} data-eltern="erklaerung-zurueckziehen" onClick={() => onZurueckziehen(offen)}
                  className="h-11 px-3.5 rounded-xl border border-amber-300 bg-white text-sm font-semibold text-amber-900 flex items-center gap-2 disabled:opacity-60">
                  <Undo2 size={15} /> Erklärung zurückziehen
                </button>
                {offen.sofortEntfallen.length > 0 && (
                  <p className="text-xs text-amber-900" data-eltern="zurueckziehen-hinweis">
                    Was schon jetzt gilt, kommt mit dem Zurückziehen nicht zurück — &bdquo;geht allein&ldquo; trägt nur die
                    Einrichtung wieder ein.
                  </p>
                )}
              </div>
            )
            : (
              <p className="text-xs text-amber-900" data-eltern="erklaerung-nicht-meine">
                Zurückziehen kann nur, wer sie eingereicht hat. Erklären Sie selbst etwas, tritt Ihre Erklärung an die
                Stelle dieser.
              </p>
            )}
        </div>
      )}

      {letzte && (
        letzte.status === 'abgelehnt'
          ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-1.5" data-eltern="erklaerung-letzte" data-status="abgelehnt">
              <p className="text-sm font-semibold text-red-800 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{wessen(letzte)} vom {wann(letzte.eingereichtAm)} hat die Einrichtung nicht übernommen.</span>
              </p>
              {letzte.grund && <p className="text-sm text-red-800" data-eltern="erklaerung-grund">Die Einrichtung schreibt: &bdquo;{letzte.grund}&ldquo;</p>}
              <p className="text-xs text-red-800">
                Es gilt, was oben steht
                {letzte.sofortEntfallen.length > 0 && ` — auch, was mit dem Einreichen schon entfallen ist (${sofortInWorten(vorname, letzte.sofortEntfallen)})`}
                . Sie können eine neue Erklärung einreichen.
              </p>
            </div>
          )
          : (
            <p className={`text-xs ${letzte.status === 'uebernommen' ? 'text-teal-800' : 'text-gray-500'}`}
              data-eltern="erklaerung-letzte" data-status={letzte.status}>
              {letzte.status === 'uebernommen'
                ? `${wessen(letzte)} vom ${wann(letzte.eingereichtAm)} hat die Einrichtung am ${wann(letzte.erledigtAm)} übernommen.`
                : `${wessen(letzte)} vom ${wann(letzte.eingereichtAm)}: ${statusInWorten(letzte.status)}.`}
            </p>
          )
      )}

      <Button variant="ghost" className="w-full h-12 border border-gray-300 bg-white text-navy hover:bg-gray-50"
        disabled={arbeitet} onClick={onErklaeren} data-eltern="heimweg-erklaeren">
        <FileSignature size={16} className="mr-2" />
        {offen ? 'Neu erklären' : 'Heimweg erklären'}
      </Button>

      {frueher.length > 0 && (
        <details className="text-xs text-gray-600" data-eltern="erklaerung-verlauf">
          <summary className="cursor-pointer font-semibold py-1">
            {frueher.length === 1 ? 'Eine frühere Erklärung' : `${frueher.length} frühere Erklärungen`}
          </summary>
          <ul className="mt-1 space-y-1.5">
            {frueher.map(e => (
              <li key={e.id} data-erklaerung-status={e.status}>
                <span className="font-semibold text-navy">{wann(e.eingereichtAm)}</span>
                {' · '}{e.vonMir ? 'von Ihnen' : e.name ? `von ${e.name}` : 'von einem anderen Zugang'}
                {' · '}{statusInWorten(e.status)}
                <span className="block">{erklaerungInWorten(e.woche)}</span>
                {e.status === 'abgelehnt' && e.grund && <span className="block">Die Einrichtung schrieb: &bdquo;{e.grund}&ldquo;</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

// ── Das Formular ────────────────────────────────────────────────────────────

interface Eingabe { an: boolean; um: string; art: 'allein' | 'abholung'; hinweis: string }
/** Ein neuer Tag heißt zuerst „wird abgeholt" — siehe §4. */
const LEER: Eingabe = { an: false, um: '15:00', art: 'abholung', hinweis: '' }
/** 16 Pixel Schrift: Darunter zoomt ein iPhone beim Antippen in das Feld hinein. */
const FELD = 'h-11 px-2.5 rounded-lg border border-gray-300 text-base text-navy bg-white'

const KEIN_NETZ = 'Kein Netz — die Erklärung ist NICHT eingereicht. Bitte versuchen Sie es noch einmal, sobald Sie wieder Netz haben.'

async function einreichen(daten: unknown): Promise<{ ok: boolean; status: number; body: Record<string, any> }> {
  try {
    const r = await fetch('/api/eltern/heimweg', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
    })
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, status: 0, body: {} }
  }
}

export function Erklaerformular({ stand, onSchliessen, onFertig }: {
  /** Das Kind, für das erklärt wird — `null`: Das Formular ist zu. */
  stand: HeimwegFuerEltern | null
  onSchliessen: () => void
  onFertig: (text: string) => Promise<void>
}) {
  const [schritt, setSchritt] = useState<1 | 2>(1)
  const [eingaben, setEingaben] = useState<Record<number, Eingabe>>({})
  /** Womit die Zeilen gefüllt wurden — steht im ersten Schritt. */
  const [ausgang, setAusgang] = useState<'eigene' | 'akte'>('akte')
  const [name, setName] = useState('')
  const [passwort, setPasswort] = useState('')
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)
  const kindId = stand?.kindId

  // Gefüllt wird beim ÖFFNEN (§5): `stand` kommt mit jedem Nachladen neu an,
  // und davon soll nichts Getipptes verschwinden. Deshalb über einen Zeiger.
  const standJetzt = useRef(stand)
  standJetzt.current = stand
  useEffect(() => {
    const s = standJetzt.current
    const a = erklaerungAusgang(s?.heimweg ?? [], s?.offen ?? null)
    const e: Record<number, Eingabe> = {}
    for (const h of a.woche) e[h.wochentag] = { an: true, um: h.um, art: h.art, hinweis: h.hinweis ?? '' }
    setEingaben(e); setAusgang(a.von)
    setSchritt(1); setName(''); setPasswort(''); setFehler('')
  }, [kindId])

  if (!stand) return <Modal open={false} onClose={onSchliessen}>{null}</Modal>

  const { vorname, offen } = stand
  // Montag bis Freitag — und jeder Tag, an dem schon etwas steht.
  const tage = Array.from(new Set([
    1, 2, 3, 4, 5, ...stand.heimweg.map(h => h.wochentag), ...Object.keys(eingaben).map(Number),
  ])).sort((a, b) => a - b)
  const setze = (w: number, teil: Partial<Eingabe>) =>
    setEingaben(e => ({ ...e, [w]: { ...(e[w] ?? LEER), ...teil } }))

  const p = heimwegPruefen(tage.filter(w => eingaben[w]?.an)
    .map(w => ({ wochentag: w, um: eingaben[w].um, art: eingaben[w].art, hinweis: eingaben[w].hinweis })))
  const aenderungen = p.ok ? aenderungenFuerEltern(stand.heimweg, p.woche) : []
  const sofort = aenderungen.filter(a => a.sofort).map(a => a.wochentag)
  const hinweise = p.ok ? p.woche.filter(h => h.hinweis) : []

  const senden = async () => {
    if (!p.ok) return
    // Meldet der Browser selbst „kein Netz", geht nichts hinaus — dann lässt sich genau das sagen (§6).
    // Umgekehrt gilt es nicht: „Netz da" heißt nicht, dass die Antwort ankommt.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setFehler(KEIN_NETZ); return }
    setFehler(''); setSendet(true)
    const r = await einreichen({ kindId: stand.kindId, heimweg: p.woche, name, passwort })
    setSendet(false)
    if (r.ok) { await onFertig(eingereichtInWorten(vorname, r.body)); return }
    // Ein falsches Kennwort bleibt nicht im Feld stehen.
    if (r.status === 401) setPasswort('')
    setFehler(
      r.status === 503 && r.body.error === 'offline'
        ? KEIN_NETZ
        : r.status === 0
          // §6 Die Anfrage ging hinaus, die Antwort kam nicht.
          ? 'Keine Antwort — ob die Erklärung angekommen ist, steht nicht fest. Schließen Sie dieses Fenster und laden '
            + 'Sie die Seite neu: Wartet dort eine Erklärung von Ihnen, ist sie angekommen.'
          : typeof r.body.error === 'string' && r.body.error ? r.body.error : 'Die Erklärung konnte nicht eingereicht werden.',
    )
  }

  const ersetzt = offen && (
    <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="erklaerung-ersetzt-hinweis">
      {offen.vonMir
        ? `Ihre Erklärung vom ${wann(offen.eingereichtAm)} wartet noch. Mit einer neuen wird sie ersetzt.`
        : `Es wartet schon eine Erklärung von ${offen.name ?? 'einem anderen Zugang'} (vom ${wann(offen.eingereichtAm)}): `
          + `${erklaerungInWorten(offen.woche)}. Mit Ihrer Erklärung wird sie ersetzt.`}
    </p>
  )

  return (
    <Modal open onClose={onSchliessen} schliesstAmRand={false}
      title={schritt === 1 ? `Heimweg für ${vorname} erklären` : 'Unterschreiben'}>
      {schritt === 1 ? (
        <div className="space-y-3.5" data-eltern="erklaerformular" data-schritt="1">
          <p className="text-sm text-gray-600 bg-gray-50 rounded-xl px-3 py-2.5 flex items-start gap-2">
            <ShieldCheck size={16} className="text-teal-600 shrink-0 mt-0.5" />
            <span>
              Tragen Sie die ganze Woche ein, wie sie gelten soll. Was hier nicht angehakt ist, gilt mit dieser
              Erklärung nicht mehr als fest vereinbart.
            </span>
          </p>
          {ersetzt}
          <p className="text-xs text-gray-500" data-eltern="erklaerung-ausgang" data-von={ausgang}>
            {ausgang === 'eigene'
              ? 'Ausgefüllt mit Ihrer Erklärung, die noch wartet.'
              : stand.heimweg.length > 0 ? 'Ausgefüllt mit dem, was jetzt gilt.' : 'Bisher ist nichts fest vereinbart.'}
          </p>

          <div className="space-y-2">
            {tage.map(w => {
              const e = eingaben[w] ?? LEER
              return (
                <div key={w} className="rounded-xl border border-gray-200 p-3 space-y-2" data-erklaerung-tag={w} data-an={e.an ? '1' : '0'}>
                  <label className="flex items-center gap-2.5 text-sm font-semibold text-navy">
                    <input type="checkbox" className="w-5 h-5 shrink-0" name={`erklaerung-an-${w}`} checked={e.an}
                      onChange={x => setze(w, { an: x.target.checked })} />
                    <span>{tagname(w)}</span>
                    {!e.an && <span className="font-normal text-gray-500">— nichts fest vereinbart</span>}
                  </label>
                  {e.an && (
                    <>
                      <div className="flex flex-wrap gap-2">
                        <input type="time" value={e.um} name={`erklaerung-um-${w}`} aria-label={`${tagname(w)}: Uhrzeit`}
                          onChange={x => setze(w, { um: x.target.value })} className={`${FELD} w-[124px] shrink-0`} />
                        <select value={e.art} name={`erklaerung-art-${w}`} aria-label={`${tagname(w)}: abgeholt oder allein`}
                          onChange={x => setze(w, { art: x.target.value === 'allein' ? 'allein' : 'abholung' })}
                          className={`${FELD} flex-1 min-w-[150px]`}>
                          <option value="abholung">wird abgeholt</option>
                          <option value="allein">geht allein</option>
                        </select>
                      </div>
                      <input type="text" value={e.hinweis} name={`erklaerung-hinweis-${w}`} maxLength={HEIMWEG_HINWEIS_MAX}
                        aria-label={`${tagname(w)}: Hinweis`} placeholder="Hinweis für die Gruppe (freiwillig)"
                        onChange={x => setze(w, { hinweis: x.target.value })} className={`${FELD} w-full`} />
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {p.ok
            ? (
              <p className="text-sm text-gray-700" data-eltern="erklaerung-vorschau">
                Sie erklären: <span className="font-semibold text-navy">
                  {p.woche.length > 0 ? heimwegwocheInWorten(p.woche) : 'kein fester Heimweg'}
                </span>
              </p>
            )
            : (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="erklaerung-ungueltig" role="alert">
                {p.text}
              </p>
            )}
          <div className="flex gap-2">
            <Button className="flex-1 h-12" disabled={!p.ok} onClick={() => { setFehler(''); setSchritt(2) }} data-eltern="erklaerung-weiter">
              Weiter zur Unterschrift
            </Button>
            <Button variant="ghost" className="h-12 border border-gray-200" onClick={onSchliessen}>Abbrechen</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5" data-eltern="erklaerformular" data-schritt="2">
          <div className="rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-3 space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Unter diesen Satz setzen Sie Ihren Namen</p>
            <p className="text-sm text-navy leading-relaxed" data-eltern="erklaerung-wortlaut">
              {p.ok ? heimwegWortlaut(vorname, p.woche) : ''}
            </p>
            {hinweise.length > 0 && (
              <p className="text-xs text-gray-600" data-eltern="erklaerung-hinweise">
                Dazu als Hinweis für die Gruppe — {hinweise.map(h => `${tagname(h.wochentag)}: ${h.hinweis}`).join('; ')}
              </p>
            )}
          </div>

          <div className="space-y-1" data-eltern="erklaerung-aenderungen">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Gegenüber dem, was jetzt gilt</p>
            {aenderungen.length === 0
              ? (
                <p className="text-sm text-gray-700" data-eltern="erklaerung-aendert-nichts">
                  Es ändert sich nichts — Sie erklären, was schon gilt. Mit Ihrer Erklärung liegt es dann mit Ihrem Namen vor.
                </p>
              )
              : (
                <ul className="text-sm text-navy space-y-1">
                  {aenderungen.map(a => (
                    <li key={a.wochentag} data-aenderung-tag={a.wochentag} data-sofort={a.sofort ? '1' : '0'}>
                      <span className="font-semibold">{tagname(a.wochentag)}:</span> {a.text}
                      {a.sofort && (
                        <>{' '}<span className="inline-block text-[11px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5">&bdquo;allein&ldquo; entfällt sofort</span></>
                      )}
                    </li>
                  ))}
                </ul>
              )}
          </div>

          {sofort.length > 0 && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="erklaerung-sofort-hinweis">
              <strong>Gilt sofort:</strong> {sofortInWorten(vorname, sofort)} Das gilt mit dem Einreichen, nicht erst mit
              der Übernahme — und es kommt mit dem Zurückziehen nicht zurück: &bdquo;Geht allein&ldquo; trägt nur die Einrichtung
              wieder ein.
            </p>
          )}
          <p className="text-xs text-gray-600">
            {sofort.length > 0
              ? 'Alles andere gilt erst, wenn die Einrichtung die Erklärung übernommen hat.'
              : 'Die Erklärung gilt erst, wenn die Einrichtung sie übernommen hat.'}
            {' '}Die Einrichtung und weitere Sorgeberechtigte mit einem Zugang werden benachrichtigt.
          </p>
          {ersetzt}

          {stand.meinName
            ? (
              <div className="rounded-xl border border-gray-200 p-3.5 space-y-2.5">
                {/*
                  `!text-base`: Das gemeinsame Feld hat 14 Pixel Schrift, und darunter zoomt ein iPhone beim
                  Antippen hinein — hier in ein Fenster, das danach nicht mehr auf den Bildschirm passt. Gemessen
                  von `browser/kita-eltern-erklaerung.mjs`; die erste Fassung hatte die 14 Pixel.
                */}
                <Input label="Ihr Name" name="erklaerung-name" value={name} autoComplete="off" maxLength={ERKLAERUNG_NAME_MAX}
                  className="!text-base" hint={`So, wie die Einrichtung ihn führt: ${stand.meinName}`}
                  onChange={e => setName(e.target.value)} />
                <Input label="Ihr Kennwort" type="password" name="erklaerung-passwort" value={passwort} className="!text-base"
                  autoComplete="current-password" onChange={e => setPasswort(e.target.value)} />
                <p className="text-xs text-gray-500">
                  Ihr Name und das Kennwort, mit dem Sie sich anmelden, sind Ihre Unterschrift unter dem Satz oben.
                </p>
              </div>
            )
            : (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="erklaerung-kein-name">
                Für diesen Zugang ist kein Name eingetragen — damit lässt sich nicht unterschreiben. Bitte sprechen Sie
                die Einrichtung an.
              </p>
            )}

          {fehler && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="erklaerung-fehler" role="alert">
              {fehler}
            </p>
          )}
          <Button className="w-full h-12" disabled={sendet || !p.ok || !stand.meinName || !name.trim() || !passwort}
            onClick={() => void senden()} data-eltern="erklaerung-senden">
            {sendet ? 'Wird eingereicht …' : 'Erklärung einreichen'}
          </Button>
          <div className="flex gap-2">
            {/* Zurück leert Namen und Kennwort (§1): Sie standen unter einem anderen Satz. */}
            <Button variant="ghost" className="flex-1 h-12 border border-gray-200" disabled={sendet} data-eltern="erklaerung-zurueck"
              onClick={() => { setSchritt(1); setName(''); setPasswort(''); setFehler('') }}>
              Woche ändern
            </Button>
            <Button variant="ghost" className="h-12 border border-gray-200" disabled={sendet} onClick={onSchliessen}>Abbrechen</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
