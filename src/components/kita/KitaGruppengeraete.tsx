'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Plus, Power, RefreshCw, TabletSmartphone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { BEZEICHNUNG_MAX, ENTSPERRT_MINUTEN } from '@/lib/kita/geraet'
import {
  blattstand, geraeteadresse, geraetename, geraetestand, geraetevorschlag, pinzeile, type Codeblatt,
} from '@/lib/kita/geraeteverwaltung'
import { KitaPinKarte } from './KitaPinKarte'

/**
 * §385 Die Gruppengeräte eines Hauses — anlegen, verbinden, neu verbinden,
 * ausschalten; und wer eine PIN hat.
 *
 * WAS DIE LEITUNG HIER BEKOMMT
 * Für jedes Tablet im Gruppenraum eine Zeile. Ein Gerät anlegen heißt: einen
 * Namen und eine Gruppe wählen und einen Code bekommen, der am Tablet unter
 * `/geraet` eingetippt wird. Der Code gilt eine Viertelstunde und ein
 * einziges Mal, und der Server zeigt ihn nur in dieser einen Antwort — in der
 * Datenbank liegt sein Siegel. Deshalb steht er hier auf einem Blatt, das
 * offen bleibt, bis das Tablet verbunden ist, und das selbst nachsieht, ob
 * es so weit ist.
 *
 * WAS SIE NICHT BEKOMMT
 * Eine PIN. Die legt jede Fachkraft selbst fest; die Leitung sieht nur, DASS
 * jemand eine hat, und kann sie löschen.
 *
 * DREI DINGE, DIE HIER ABSICHT SIND
 *
 * (1) Eine Auskunft gilt nur, wenn seit ihrer Frage nichts Neueres begann
 *     (`folge`). Die Liste wird an vier Stellen geholt: beim Laden, nach
 *     jeder Handlung, alle paar Sekunden unter einem offenen Code und wenn
 *     die Seite wieder sichtbar wird. Ohne die Zählung könnte eine Antwort
 *     von VOR „Neuer Code" nach ihm ankommen und unter dem frischen Code ein
 *     Gerät als verbunden zeigen, das eben abgemeldet wurde. Eine Handlung
 *     zählt deshalb zweimal weiter — bevor sie fragt und wenn die Antwort da
 *     ist — und trägt den neuen Stand des Geräts gleich selbst in die Liste
 *     ein. (Beim Entwickeln baut React die Seite zweimal auf; auch die
 *     Antwort an den ersten Aufbau gilt damit nicht — die Lehre aus §383.)
 *
 * (2) Eine Handlung nach der anderen (`beschaeftigt`). Zwei „Neuer Code"
 *     kurz hintereinander ergäben zwei Codes, von denen nur der zweite gilt
 *     — und welche Antwort zuletzt ankommt, entscheidet das Netz. Das Blatt
 *     zeigte dann womöglich den toten.
 *
 * (3) Was abgeschickt wird, ist, was im Formular STEHT. Haus und Gruppe sind
 *     Auswahlfelder, die ihren ersten Eintrag zeigen, ohne dass jemand ihn
 *     gewählt hat — und wer erst eine Gruppe wählt und dann das Haus
 *     wechselt, hat hinter dem Feld noch die Gruppe des alten Hauses stehen,
 *     während es die erste des neuen zeigt. Abgeschickt wird deshalb nicht
 *     der Zustand dahinter, sondern derselbe Wert, den das Feld zeigt
 *     (`hier`, `gewaehlt`).
 *
 * WAS NICHT GEPRÜFT WIRD, UND WARUM DAS SO BLEIBT
 * „PIN entziehen", „Neuer Code" und „Ausschalten" gelten dem, was JETZT am
 * Server steht, nicht dem, was die Zeile zeigte, als sie geladen wurde: Hat
 * die Fachkraft inzwischen selbst eine neue PIN festgelegt, ist auch die
 * fort. Das ist bei allen dreien die sichere Richtung — nachher gilt, was
 * die Leitung wollte (keine PIN, kein altes Tablet), und der Schaden ist ein
 * zweites Festlegen oder ein zweiter Code.
 */

interface Geraet {
  id: string; bezeichnung: string; locationId: string; unitId: string; gruppe: string | null
  zustand: 'wartet' | 'gekoppelt' | 'offen'
  codeBis: string | null; gekoppeltAm: string | null; zuletztAm: string | null; entsperrt: boolean
}
interface Person { employeeId: string; name: string; locationId: string | null; gesetztAm: string | null; pauseBis: string | null }
interface Daten {
  geraete: Geraet[]
  fachkraefte: Person[]
  gruppen: { id: string; name: string; locationId: string }[]
  standorte: { id: string; name: string }[]
  codeMinuten: number
}
type Antwort = { ok: boolean; body: Record<string, any> }

/** Wie oft die Liste unter einem offenen Code nachsieht, ob das Tablet verbunden ist. */
const NACHSEHEN_MS = 5_000

async function anfrage(pfad: string, methode: string, daten?: unknown): Promise<Antwort> {
  try {
    const r = await fetch(pfad, {
      method: methode, headers: { 'Content-Type': 'application/json' },
      body: daten === undefined ? undefined : JSON.stringify(daten),
    })
    return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, body: { error: 'offline' } }
  }
}

const MARKE = {
  verbunden: 'bg-teal-50 text-teal-700',
  entsperrt: 'bg-teal-600 text-white',
  wartet: 'bg-sky-50 text-sky-800',
  abgelaufen: 'bg-amber-50 text-amber-900',
} as const

export function KitaGruppengeraete() {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [neu, setNeu] = useState(false)
  const [ort, setOrt] = useState('')
  const [gruppe, setGruppe] = useState('')
  const [name, setName] = useState('')
  const [meldung, setMeldung] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const [blatt, setBlatt] = useState<Codeblatt | null>(null)
  const [jetzt, setJetzt] = useState(() => Date.now())
  const [anstoss, setAnstoss] = useState(0)
  const folge = useRef(0)
  const beschaeftigt = useRef(false)

  const laden = useCallback(async () => {
    const nummer = ++folge.current
    const r = await anfrage('/api/kita/geraete', 'GET')
    if (nummer !== folge.current) return
    if (r.ok) { setD(r.body as Daten); setFehler('') }
    else setFehler(fehlertext(r.body, 'Die Gruppengeräte konnten nicht geladen werden.'))
  }, [])
  const abgebaut = useCallback(() => { folge.current++ }, [])
  useEffect(() => {
    void laden()
    return abgebaut
  }, [laden, abgebaut])

  // Wer vom Tablet zurückkommt, soll nicht die Liste von vorhin lesen.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [laden])

  const zumBlatt = blatt ? d?.geraete.find(g => g.id === blatt.geraetId) : undefined
  const stand = blatt ? blattstand(blatt, zumBlatt, jetzt) : null
  const wartet = stand?.art === 'wartet'

  // Unter einem offenen Code: die Frist mitzählen und nachsehen, ob das Tablet
  // da ist. Nur solange gewartet wird — verbunden, abgelaufen oder
  // geschlossen, und beides hört auf.
  useEffect(() => {
    if (!wartet) return
    const uhr = setInterval(() => setJetzt(Date.now()), 1_000)
    const nachsehen = setInterval(() => {
      if (document.visibilityState === 'visible') void laden()
    }, NACHSEHEN_MS)
    return () => { clearInterval(uhr); clearInterval(nachsehen) }
  }, [wartet, laden])

  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="gruppengeraete">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  // (3) Was die Auswahlfelder ZEIGEN — und nichts anderes wird abgeschickt.
  const hier = d.standorte.some(s => s.id === ort) ? ort : d.standorte[0]?.id ?? ''
  const gruppenHier = d.gruppen.filter(g => g.locationId === hier)
  const gewaehlt = gruppenHier.some(g => g.id === gruppe) ? gruppe : gruppenHier[0]?.id ?? ''
  const gruppenname = gruppenHier.find(g => g.id === gewaehlt)?.name ?? ''
  const ortName = (id: string | null) => d.standorte.find(s => s.id === id)?.name ?? ''
  const mehrereHaeuser = d.standorte.length > 1

  /**
   * (1) und (2): eine Handlung. `null`, wenn schon eine unterwegs ist.
   */
  const handlung = async (pfad: string, methode: string, daten?: unknown): Promise<Antwort | null> => {
    if (beschaeftigt.current) return null
    beschaeftigt.current = true; setLaeuft(true); folge.current++
    const r = await anfrage(pfad, methode, daten)
    folge.current++; beschaeftigt.current = false; setLaeuft(false)
    return r
  }

  /** Den Code aus einer Antwort zeigen — und den Stand des Geräts aus DERSELBEN Antwort in die Liste tragen. */
  const zeigeCode = (r: Antwort) => {
    const g = r.body.geraet as Geraet
    setD(alt => alt && {
      ...alt,
      geraete: alt.geraete.some(x => x.id === g.id) ? alt.geraete.map(x => x.id === g.id ? g : x) : [...alt.geraete, g],
    })
    setBlatt({
      geraetId: g.id, bezeichnung: g.bezeichnung, code: String(r.body.code ?? ''), bis: g.codeBis,
      minuten: Number(r.body.codeMinuten) || d.codeMinuten, gezeigtUm: Date.now(),
    })
    setJetzt(Date.now())
  }

  const anlegen = async () => {
    setMeldung('')
    const r = await handlung('/api/kita/geraete', 'POST', { unitId: gewaehlt, bezeichnung: geraetename(name, gruppenname) })
    if (!r) return
    if (!r.ok) { setMeldung(fehlertext(r.body, 'Das Gerät konnte nicht angelegt werden.')); return }
    setNeu(false); setName('')
    zeigeCode(r)
    showToast('Gerät angelegt', 'success')
    await laden()
  }

  const neuerCode = async (g: Geraet) => {
    if (g.zustand === 'gekoppelt' && !window.confirm(
      `Neuen Code für „${g.bezeichnung}" holen? Das Tablet, das jetzt verbunden ist, wird sofort abgemeldet — es braucht dann den neuen Code.`)) return
    const r = await handlung(`/api/kita/geraete/${g.id}/code`, 'POST')
    if (!r) return
    if (r.ok) zeigeCode(r)
    else showToast(fehlertext(r.body, 'Es konnte kein neuer Code geholt werden.'), 'error')
    await laden()
  }

  const ausschalten = async (g: Geraet) => {
    if (!window.confirm(
      `„${g.bezeichnung}" ausschalten? ${g.zustand === 'gekoppelt' ? 'Das verbundene Tablet wird sofort abgemeldet. ' : ''}`
      + 'Wieder einschalten lässt es sich nicht — wer das Tablet weiter benutzen will, legt ein neues Gerät an.')) return
    const r = await handlung(`/api/kita/geraete/${g.id}`, 'DELETE')
    if (!r) return
    if (r.ok) {
      // Ein Blatt zu diesem Gerät hat sich erledigt. (Schaltet es jemand ANDERES aus, bleibt das Blatt und sagt es: „fort".)
      setBlatt(b => b?.geraetId === g.id ? null : b)
      showToast('Ausgeschaltet', 'success')
    } else showToast(fehlertext(r.body, 'Das Gerät konnte nicht ausgeschaltet werden.'), 'error')
    await laden()
  }

  const pinEntziehen = async (p: Person) => {
    if (!window.confirm(
      `Die PIN von ${p.name} entziehen? Ein Tablet, das gerade mit dieser PIN offen ist, sperrt sich sofort. `
      + `${p.name} kann im eigenen Zugang jederzeit eine neue PIN festlegen.`)) return
    const r = await handlung(`/api/kita/pin?employeeId=${encodeURIComponent(p.employeeId)}`, 'DELETE')
    if (!r) return
    if (r.ok) {
      showToast(r.body.entfernt > 0 ? 'PIN entzogen' : 'Diese PIN gab es schon nicht mehr', 'success')
      setAnstoss(n => n + 1)
    } else showToast(fehlertext(r.body, 'Die PIN konnte nicht entzogen werden.'), 'error')
    await laden()
  }

  const mitPins = d.geraete.length > 0 || d.fachkraefte.length > 0

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="gruppengeraete">
      <div className="flex items-start gap-3">
        <TabletSmartphone size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Gruppengeräte</h2>
          <p className="text-sm text-gray-600 mt-1">
            Ein Tablet, das im Gruppenraum bleibt. Es zeigt die Tagesliste seiner einen Gruppe — aber erst,
            wenn eine Fachkraft ihre PIN eingibt, und {ENTSPERRT_MINUTEN} Minuten nach der letzten Berührung
            sperrt es sich wieder. Was daran gebucht wird, trägt den Namen der Fachkraft, deren PIN es
            geöffnet hat.
          </p>
        </div>
      </div>

      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
        Das Tablet selbst hat kein Passwort — es ist das Gerät, das einmal mit einem Code verbunden wurde.
        Geht eines verloren oder verlässt es das Haus: hier ausschalten. Es ist dann sofort abgemeldet,
        und ohne neuen Code öffnet es nichts mehr.
      </p>

      {blatt && stand && (
        <div className="rounded-xl border-2 border-teal-200 bg-teal-50/50 p-4 space-y-3" role="status" aria-live="polite"
          data-kita="geraet-blatt" data-stand={stand.art} data-blatt-fuer={blatt.geraetId}>
          <p className="text-sm font-bold text-navy">
            {stand.art === 'verbunden' ? blatt.bezeichnung : <>Code für &bdquo;{blatt.bezeichnung}&ldquo;</>}
          </p>
          {stand.art === 'wartet' ? (
            <>
              <p className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.15em] text-navy select-all break-all" data-kita="geraet-code">
                {blatt.code}
              </p>
              <p className="text-sm text-gray-700" data-kita="geraet-frist">{stand.satz}</p>
              <ol className="text-sm text-gray-700 list-decimal pl-5 space-y-1">
                <li>
                  Am Tablet den Browser öffnen und diese Adresse eintippen:
                  {/* In einer eigenen Zeile und nur im Notfall umbrochen: Mitten im Wort geteilt („okun-workfo / rce.com") tippt sie niemand ab. */}
                  <strong className="block text-navy break-words" data-kita="geraet-adresse">{geraeteadresse(window.location.origin)}</strong>
                </li>
                <li>Dort den Code eingeben.</li>
                <li>Hier steht, sobald das Tablet verbunden ist — die Seite sieht selbst nach.</li>
              </ol>
              <p className="text-xs text-gray-500">
                Der Code wird nicht noch einmal gezeigt. Wer ihn verliert, holt mit &bdquo;Neuer Code&ldquo; einen neuen.
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-700" data-kita="geraet-frist">{stand.satz}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {(stand.art === 'abgelaufen' || stand.art === 'ersetzt') && zumBlatt && (
              <Button size="sm" disabled={laeuft} onClick={() => void neuerCode(zumBlatt)} data-kita="blatt-neuer-code">
                <RefreshCw size={15} /> Neuer Code
              </Button>
            )}
            <Button size="sm" variant={stand.art === 'verbunden' ? 'primary' : 'ghost'}
              className={stand.art === 'verbunden' ? '' : 'border border-gray-200 bg-white'}
              onClick={() => setBlatt(null)} data-kita="blatt-schliessen">
              {stand.art === 'verbunden' ? 'Fertig' : 'Schließen'}
            </Button>
          </div>
        </div>
      )}

      {d.geraete.length === 0 && !neu && (
        <p className="text-sm text-gray-500" data-kita="geraete-leer">Noch kein Gruppengerät angelegt.</p>
      )}

      <div className="space-y-2">
        {d.geraete.map(g => {
          const s = geraetestand(g)
          return (
            <div key={g.id} data-geraetezeile={g.id} data-zustand={s.marke} className="rounded-xl border border-gray-200 px-3.5 py-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy break-words">{g.bezeichnung}</p>
                  <p className="text-xs text-gray-500">
                    {[
                      g.gruppe ? `Gruppenraum: ${g.gruppe}` : 'Die Gruppe gibt es nicht mehr',
                      mehrereHaeuser ? ortName(g.locationId) : null,
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg shrink-0 ${MARKE[s.marke]}`} data-kita="geraet-schild">
                  {s.schild}
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1.5" data-kita="geraet-satz">{s.satz}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2.5 text-xs font-semibold">
                <button type="button" className="text-brand-dark flex items-center gap-1 disabled:opacity-50" disabled={laeuft}
                  onClick={() => void neuerCode(g)} data-kita="geraet-neuer-code">
                  <RefreshCw size={12} /> Neuer Code
                </button>
                <button type="button" className="text-red-700 flex items-center gap-1 disabled:opacity-50" disabled={laeuft}
                  onClick={() => void ausschalten(g)} data-kita="geraet-ausschalten">
                  <Power size={12} /> Ausschalten
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {neu ? (
        <form className="rounded-xl border border-gray-200 p-3.5 space-y-3" data-kita="geraet-neu"
          onSubmit={e => { e.preventDefault(); void anlegen() }}>
          {mehrereHaeuser && (
            <label className="block text-sm font-semibold text-navy">Haus
              <select value={hier} onChange={e => setOrt(e.target.value)} name="geraet-ort"
                className="mt-1.5 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-normal text-navy bg-white">
                {d.standorte.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
          )}
          {gruppenHier.length === 0 ? (
            <p className="text-sm text-gray-600" data-kita="geraet-ohne-gruppe">
              In diesem Haus gibt es noch keine Gruppe. Ein Gruppengerät gehört immer zu einer Gruppe — es zeigt
              nur deren Kinder.
            </p>
          ) : (
            <>
              <label className="block text-sm font-semibold text-navy">In welchem Gruppenraum steht es?
                <select value={gewaehlt} onChange={e => setGruppe(e.target.value)} name="geraet-gruppe"
                  className="mt-1.5 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-normal text-navy bg-white">
                  {gruppenHier.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </label>
              <Input label="Wie das Gerät heißt" name="geraet-name" value={name} placeholder={geraetevorschlag(gruppenname)}
                onChange={e => setName(e.target.value)} maxLength={BEZEICHNUNG_MAX}
                hint="Leer gelassen, heißt es wie der Vorschlag. Der Name steht am Tablet und im Zugriffsprotokoll." />
            </>
          )}
          {meldung && <p className="text-sm text-red-700" data-kita="geraet-meldung">{meldung}</p>}
          <div className="flex gap-2">
            {gruppenHier.length > 0 && (
              <Button size="sm" type="submit" className="flex-1" loading={laeuft} data-kita="geraet-anlegen">Anlegen und Code zeigen</Button>
            )}
            <Button size="sm" type="button" variant="ghost" className="border border-gray-200"
              onClick={() => { setNeu(false); setMeldung('') }}>Abbrechen</Button>
          </div>
        </form>
      ) : (
        <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => setNeu(true)} data-kita="geraet-hinzu">
          <Plus size={15} /> Gerät anlegen
        </Button>
      )}

      {mitPins && (
        <div className="border-t border-gray-100 pt-4 space-y-3" data-kita="geraete-pins">
          <div>
            <h3 className="text-sm font-bold text-navy">Wer hat eine PIN?</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Jede Fachkraft legt ihre PIN selbst fest — in ihrem Zugang unter &bdquo;Gruppe&ldquo;, ganz unten.
              Sehen kann eine PIN niemand, auch die Leitung nicht.
            </p>
          </div>
          {d.fachkraefte.length === 0 ? (
            <p className="text-sm text-gray-500" data-kita="pins-leer">Noch niemand. Ohne PIN lässt sich kein Tablet entsperren.</p>
          ) : (
            <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
              {d.fachkraefte.map(p => {
                const z = pinzeile(p)
                return (
                  <div key={p.employeeId} data-pin-von={p.employeeId} className="px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-navy min-w-0 break-words">{p.name}</span>
                    <span className="text-xs text-gray-500">
                      {[z.seit, mehrereHaeuser ? ortName(p.locationId) : null].filter(Boolean).join(' · ')}
                    </span>
                    {z.ruht && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-900">{z.ruht}</span>}
                    <button type="button" className="ml-auto text-xs font-semibold text-red-700 disabled:opacity-50" disabled={laeuft}
                      onClick={() => void pinEntziehen(p)} data-kita="pin-entziehen">
                      PIN entziehen
                    </button>
                  </div>
                )
              })}
            </div>
          )}
          <KitaPinKarte immer anstoss={anstoss} onGeaendert={() => void laden()} />
        </div>
      )}
    </div>
  )
}
