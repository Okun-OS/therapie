'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Clock, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { KitaTuerschilder } from './KitaTuerschilder'
import { KitaGruppengeraete } from './KitaGruppengeraete'
import { KitaBesetzung } from './KitaBesetzung'
import { KitaAktenfelder } from './KitaAktenfelder'
import { fehlertext } from '@/lib/kita/fehlertext'

/**
 * §307 Was ein Haus für sich einstellt — bisher: ab wann ein Kind als
 * „nicht erschienen" gilt.
 *
 * JE HAUS. Jede Kita hat hier ihre eigene Gepflogenheit, und die Leitung des
 * einen Hauses stellt nicht die Regel des anderen. Wer mehrere Häuser sieht
 * (die Träger-Ebene), wählt oben, für welches sie gerade einstellt.
 *
 * DER ZWEITE SCHALTER STEHT FÜR SICH
 * Ob die Gruppe ein fehlendes Kind hervorgehoben bekommt und ob die ELTERN
 * eine Nachricht erhalten, sind zwei Entscheidungen. Die erste bleibt im
 * Haus. Die zweite geht nach draußen — sie ist von Haus aus ausgeschaltet,
 * und der Text darunter sagt, was sie auslöst, bevor jemand sie einschaltet.
 */

interface Hausregel {
  locationId: string
  name: string
  an: boolean
  karenzMinuten: number
  hausUhrzeit: string
  elternBenachrichtigen: boolean
}

interface Formular { an: boolean; karenz: string; uhr: string; eltern: boolean }

const alsFormular = (h: Hausregel): Formular => ({
  an: h.an, karenz: String(h.karenzMinuten), uhr: h.hausUhrzeit, eltern: h.elternBenachrichtigen,
})

/** „08:00" plus Minuten — für das Beispiel unter dem Feld. */
function uhrPlus(uhr: string, minuten: number): string {
  const [h, m] = uhr.split(':').map(Number)
  const x = Math.min(h * 60 + m + minuten, 23 * 60 + 59)
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}

function Schalter({ an, onWechsel, name, label }: {
  an: boolean; onWechsel: (an: boolean) => void; name: string; label: string
}) {
  return (
    <button
      type="button" role="switch" aria-checked={an} aria-label={label} data-kita-schalter={name}
      onClick={() => onWechsel(!an)}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${an ? 'bg-teal-600' : 'bg-gray-300'}`}
    >
      <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${an ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export function KitaEinstellungen() {
  const { showToast } = useToast()
  const [haeuser, setHaeuser] = useState<Hausregel[] | null>(null)
  const [grenzen, setGrenzen] = useState({ von: 15, bis: 240 })
  const [haus, setHaus] = useState('')
  const [f, setF] = useState<Formular | null>(null)
  const [fehler, setFehler] = useState('')
  const [meldung, setMeldung] = useState('')
  const [speichert, setSpeichert] = useState(false)

  /*
   * Das Formular wird aus der Antwort des Servers gefüllt, wenn das Haus
   * wechselt oder gespeichert wurde — NICHT bei jedem Nachladen. Sonst
   * überschriebe eine spät eintreffende Antwort, was gerade getippt wird
   * (derselbe Fehler stand schon einmal in den Fristen, §302).
   */
  const gefuelltFuer = useRef<string | null>(null)

  const laden = useCallback(async (neuFuellen = false) => {
    const r = await fetch('/api/kita/einstellungen')
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setFehler(fehlertext(d, 'Die Einstellungen konnten nicht geladen werden.')); return }
    const liste: Hausregel[] = d.nichtErschienen ?? []
    setHaeuser(liste); setFehler('')
    if (d.karenzGrenzen) setGrenzen(d.karenzGrenzen)
    setHaus(alt => {
      const gewaehlt = liste.some(h => h.locationId === alt) ? alt : liste[0]?.locationId ?? ''
      if (neuFuellen || gefuelltFuer.current !== gewaehlt) {
        const h = liste.find(x => x.locationId === gewaehlt)
        setF(h ? alsFormular(h) : null)
        gefuelltFuer.current = gewaehlt
      }
      return gewaehlt
    })
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!haeuser) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }
  if (haeuser.length === 0 || !f) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">
        Für diesen Zugang ist kein Standort hinterlegt.
      </div>
    )
  }

  const hausWaehlen = (id: string) => {
    const h = haeuser.find(x => x.locationId === id)
    if (!h) return
    setHaus(id); setF(alsFormular(h)); gefuelltFuer.current = id; setMeldung('')
  }

  const karenz = Number(f.karenz)
  const karenzGueltig = Number.isInteger(karenz) && karenz >= grenzen.von && karenz <= grenzen.bis

  const speichern = async () => {
    setMeldung('')
    if (!karenzGueltig) {
      setMeldung(`Die Karenz liegt zwischen ${grenzen.von} und ${grenzen.bis} Minuten.`)
      return
    }
    setSpeichert(true)
    const r = await fetch('/api/kita/einstellungen', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nichtErschienen: {
          locationId: haus, an: f.an, karenzMinuten: karenz,
          hausUhrzeit: f.uhr, elternBenachrichtigen: f.eltern,
        },
      }),
    }).catch(() => null)
    const d = await r?.json().catch(() => ({})) ?? {}
    setSpeichert(false)
    if (r?.ok) { showToast('Einstellungen gespeichert', 'success'); await laden(true) }
    else setMeldung(fehlertext(d, 'Die Einstellungen konnten nicht gespeichert werden.'))
  }

  return (
    <div className="space-y-4" data-kita="einstellungen">
      {haeuser.length > 1 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5" htmlFor="kita-haus">
            Für welches Haus?
          </label>
          <select id="kita-haus" value={haus} onChange={e => hausWaehlen(e.target.value)}
            className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white">
            {haeuser.map(h => <option key={h.locationId} value={h.locationId}>{h.name}</option>)}
          </select>
          <p className="text-xs text-gray-500 mt-1.5">
            Jedes Haus hat seine eigene Regel. Was hier steht, gilt nur für das gewählte.
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-5">
        <div className="flex items-start gap-3">
          <Clock size={20} className="text-teal-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-navy">Wenn ein Kind nicht kommt und nicht abgemeldet ist</h2>
            <p className="text-sm text-gray-600 mt-1">
              Ein Kind, das erwartet wird und weder ankommt noch abgemeldet ist, steht in der
              Gruppenliste ganz oben. Die Fachkräfte, die gerade in der Gruppe im Dienst sind,
              bekommen einen Hinweis aufs Telefon — ohne Namen, weil er auf dem Sperrbildschirm
              erscheint.
            </p>
          </div>
          <Schalter an={f.an} name="nicht-erschienen" label="Fehlende Kinder hervorheben"
            onWechsel={an => setF(x => x && ({ ...x, an }))} />
        </div>

        <div className={`grid sm:grid-cols-2 gap-4 ${f.an ? '' : 'opacity-50 pointer-events-none'}`}
          aria-hidden={!f.an}>
          <div>
            <Input label="Wie lange nach dem vereinbarten Beginn?" name="karenz" type="number"
              inputMode="numeric" min={grenzen.von} max={grenzen.bis} step={5}
              value={f.karenz} onChange={e => setF(x => x && ({ ...x, karenz: e.target.value }))}
              hint={`Minuten, zwischen ${grenzen.von} und ${grenzen.bis}.`} />
            <p className="text-xs text-gray-500 mt-1.5" data-kita="karenz-beispiel">
              {karenzGueltig
                ? `Ein Kind, das ab 08:00 vereinbart ist, gilt ab ${uhrPlus('08:00', karenz)} als nicht erschienen — eines ab 12:00 erst ab ${uhrPlus('12:00', karenz)}.`
                : 'Gerechnet wird je Kind: vereinbarter Beginn plus diese Zeit.'}
            </p>
          </div>
          <div>
            <Input label="Für Kinder ohne eingetragene Betreuungszeit: ab" name="hausuhrzeit" type="time"
              value={f.uhr} onChange={e => setF(x => x && ({ ...x, uhr: e.target.value }))} />
            <p className="text-xs text-gray-500 mt-1.5">
              Nur der Rückfall. Sobald für ein Kind Betreuungszeiten eingetragen sind, zählt
              dessen vereinbarter Beginn.
            </p>
          </div>
        </div>

        <div className={`rounded-xl border border-gray-200 p-4 space-y-2.5 ${f.an ? '' : 'opacity-50 pointer-events-none'}`}
          aria-hidden={!f.an}>
          <div className="flex items-start gap-3">
            <Mail size={18} className="text-gray-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-navy text-sm">Auch die Eltern benachrichtigen</p>
              <p className="text-xs text-gray-600 mt-1">
                Eltern mit einem Zugang bekommen dann eine E-Mail: &bdquo;Mia ist heute noch nicht in
                der Gruppe angekommen und nicht abgemeldet.&ldquo; Sie antworten mit einem Tipp —
                &bdquo;Wir kommen später&ldquo; oder &bdquo;Heute nicht da&ldquo; —, und die Antwort steht sofort in der
                Gruppenliste. Je Kind und Tag geht höchstens eine Nachricht hinaus.
              </p>
            </div>
            <Schalter an={f.eltern} name="eltern-benachrichtigen" label="Auch die Eltern benachrichtigen"
              onWechsel={eltern => setF(x => x && ({ ...x, eltern }))} />
          </div>
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Von Haus aus ausgeschaltet, und das mit Absicht: Die Nachricht geht an Menschen
            außerhalb der Einrichtung, und sie geht an ALLE Sorgeberechtigten mit Zugang. Bei
            getrennt lebenden Eltern erfährt damit auch der Elternteil davon, der an diesem
            Morgen nicht gebracht hat. Bitte einschalten, wenn die Einrichtung das so will —
            und den Eltern vorher sagen, dass es diese Nachricht gibt.
          </p>
        </div>

        {meldung && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="einstellung-meldung">
            {meldung}
          </p>
        )}
        <Button onClick={speichern} disabled={speichert} data-kita="einstellung-speichern">
          {speichert ? 'Wird gespeichert …' : 'Speichern'}
        </Button>
      </div>

      {/* §320 Die Besetzungsregel — für das oben gewählte Haus. Mit `key`,
          damit ein angefangenes Formular nicht ins nächste Haus mitwandert. */}
      <KitaBesetzung key={haus} haus={haus} />

      {/* §311 Die Türschilder — für alle Häuser, die diese Sitzung sieht. */}
      <KitaTuerschilder />

      {/* §385 Die Gruppengeräte — die Tablets im Gruppenraum, und wer eine PIN hat. Für alle Häuser dieser Sitzung. */}
      <KitaGruppengeraete />

      {/* §328 Die eigenen Felder der Kinderakte — für alle Häuser des Trägers. */}
      <KitaAktenfelder />
    </div>
  )
}
