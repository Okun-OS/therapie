'use client'

import { useCallback, useEffect, useState } from 'react'
import { ListChecks, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { gestellteFragen, type Antwort, type Frage } from '@/lib/kita/abstimmung'
import { Antwortfelder, AntwortInWorten, tagInWorten } from '@/components/kita/Abstimmungsantwort'

/**
 * §349 „Abstimmungen" im Eltern-Bereich.
 *
 * WAS HIER STEHT
 * Was die Einrichtung die Eltern fragt — soweit es die eigenen Kinder
 * betrifft. Zum Ankreuzen, EINE Antwort je Kind: Wer zwei Kinder hat,
 * antwortet zweimal, und was die andere sorgeberechtigte Person für dasselbe
 * Kind angekreuzt hat, steht hier schon da und lässt sich ändern.
 *
 * WAS NICHT
 * Was andere Eltern geantwortet haben, wie viele geantwortet haben, die
 * Namen der Gruppen. Das entscheidet nicht diese Datei: Es verlässt den
 * Server nicht.
 *
 * WAS OHNE NETZ GESCHIEHT
 * Nichts wird gemerkt und nachgereicht (anders als die Meldung an der Tür,
 * §313): Eine Antwort gilt den Fragen, wie sie in dem Augenblick dastehen —
 * die Einrichtung kann sie ändern, solange niemand geantwortet hat. Ohne Netz
 * steht deshalb da, dass es nicht ging; die Kreuze bleiben im Formular.
 */

type Von = 'selbst' | 'andere' | 'einrichtung' | null
interface Kind { kindId: string; vorname: string; antwort: Antwort | null; am: string | null; von: Von }
interface Abstimmung {
  id: string
  titel: string
  beschreibung: string | null
  bisTag: string
  offen: boolean
  fragen: Frage[]
  kinder: Kind[]
}
interface Daten { heute: string; abstimmungen: Abstimmung[] }

/*
 * §386 In der Zeit von BERLIN, nicht in der des Geräts — wie das Gruppenbuch und die Karten der Gruppengeräte.
 * Hier stand kein `timeZone`: Auf einem Rechner in Deutschland ist das dasselbe; auf einem, dessen Uhr anders
 * steht, las man einen anderen Tag als auf der Karte daneben (gesehen im Bild einer Prüfung, deren Fenster in
 * fremder Zeit standen).
 */
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
/** Von wem die Antwort stammt — es ist EINE je Kind, und sie kann von drei Seiten kommen. */
const herkunft = (k: Kind) => {
  const wann = k.am ? ` am ${zeitpunkt(k.am)}` : ''
  if (k.von === 'einrichtung') return `Von der Einrichtung für Sie eingetragen${wann}`
  if (k.von === 'andere') return `Beantwortet von einer anderen sorgeberechtigten Person${wann}`
  return `Ihre Antwort${k.am ? ` vom ${zeitpunkt(k.am)}` : ''}`
}

export function ElternAbstimmungen() {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(true)
  /** Was gerade angekreuzt ist — je Abstimmung und Kind, solange es nicht gesendet ist. */
  const [entwurf, setEntwurf] = useState<Record<string, Antwort>>({})
  /** Wo eine vorhandene Antwort gerade geändert wird. */
  const [aendert, setAendert] = useState<Record<string, boolean>>({})
  const [meldung, setMeldung] = useState<Record<string, string>>({})
  const [sendet, setSendet] = useState('')
  /** Wo gerade gefragt wird, ob die Antwort wirklich weg soll — „Ändern" und „Zurücknehmen" liegen auf dem Telefon einen Daumen auseinander. */
  const [weg, setWeg] = useState('')

  const laden = useCallback(async () => {
    setLaedt(true)
    try {
      const r = await fetch('/api/eltern/abstimmungen')
      const rumpf = await r.json().catch(() => ({}))
      if (r.ok) { setD(rumpf as Daten); setFehler('') }
      else {
        /*
         * §349 (Nachbesserung) WAS NACH EINEM GESCHEITERTEN AUFFRISCHEN STEHEN BLEIBT
         * Lehnt der Server ab (nicht mehr angemeldet, kein Zugang mehr), ist der Stand
         * von vorhin nicht mehr der dieses Menschen — er verschwindet. Bei allem anderen
         * (kein Netz, eine Störung) bleibt er stehen, mit dem Hinweis darüber.
         *
         * VORHER verschwand er in jedem Fall: Die Karten hingen an `!fehler`. Wer gerade
         * ankreuzte, während das Netz wiederkam und das Auffrischen noch einmal
         * scheiterte, sah statt seines Formulars nur noch die Fehlermeldung — die Kreuze
         * waren nicht verloren, aber weg, bis „Noch einmal versuchen" durchging.
         * Aufgefallen ist es an einem Check, der in einem von zehn Läufen rot war.
         */
        if (r.status === 401 || r.status === 403) setD(null)
        setFehler(fehlertext(rumpf, 'Die Abstimmungen konnten nicht geladen werden.'))
      }
    } catch {
      // Das Kennwort, aus dem `fehlertext` den Satz für „keine Verbindung" macht.
      setFehler(fehlertext({ error: 'offline' }, ''))
    }
    setLaedt(false)
  }, [])
  useEffect(() => { void laden() }, [laden])

  // Zurück in der App oder wieder im Netz: Der Stand von vorhin gilt nicht mehr —
  // die andere sorgeberechtigte Person kann inzwischen geantwortet haben. Was
  // gerade angekreuzt ist, steht in `entwurf` und bleibt dabei stehen.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }
    const wiederDa = () => { void laden() }
    document.addEventListener('visibilitychange', sichtbar)
    window.addEventListener('online', wiederDa)
    return () => {
      document.removeEventListener('visibilitychange', sichtbar)
      window.removeEventListener('online', wiederDa)
    }
  }, [laden])

  const ohne = <T,>(alt: Record<string, T>, s: string) => {
    const neu = { ...alt }
    delete neu[s]
    return neu
  }
  /** Was der Server gespeichert hat, in die Liste übernehmen. */
  const uebernehmen = (abstimmungId: string, kindId: string, antwort: Antwort | null) => {
    setD(alt => alt && {
      ...alt,
      abstimmungen: alt.abstimmungen.map(a => (a.id !== abstimmungId ? a : {
        ...a,
        kinder: a.kinder.map(k => (k.kindId !== kindId ? k : {
          ...k, antwort, am: antwort ? new Date().toISOString() : null, von: antwort ? 'selbst' as const : null,
        })),
      })),
    })
  }
  const senden = async (a: Abstimmung, k: Kind, antworten: Antwort | null) => {
    const s = `${a.id}:${k.kindId}`
    setSendet(s); setMeldung(m => ohne(m, s)); setWeg('')
    let ok = false
    let status = 0
    let rumpf: Record<string, any> = { error: 'offline' }
    try {
      const r = await fetch(`/api/eltern/abstimmungen/${a.id}/antwort`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kindId: k.kindId, antworten }),
      })
      ok = r.ok; status = r.status
      rumpf = await r.json().catch(() => ({}))
    } catch { /* bleibt bei „offline" */ }
    setSendet('')
    if (!ok) {
      if (status === 404) {
        // Gelöscht, oder sie betrifft das Kind nicht mehr: Nach dem Laden steht die Karte nicht mehr da —
        // und eine Meldung AN der Karte verschwände mit ihr. Deshalb hier als Hinweis über der Seite.
        showToast('Diese Abstimmung gibt es nicht mehr, oder sie betrifft Ihr Kind nicht mehr.', 'error')
        void laden()
        return
      }
      setMeldung(m => ({ ...m, [s]: fehlertext(rumpf, 'Die Antwort konnte nicht gespeichert werden.') }))
      // Inzwischen beendet: Was hier steht, stimmt nicht mehr — die Meldung bleibt an der Karte stehen.
      if (status === 409) void laden()
      return
    }
    uebernehmen(a.id, k.kindId, (rumpf.antwort ?? null) as Antwort | null)
    setEntwurf(e => ohne(e, s)); setAendert(x => ohne(x, s))
    // Der Rahmen zeigt an „Abstimmungen" einen Punkt, solange eine Antwort fehlt — er fragt daraufhin neu.
    window.dispatchEvent(new Event('eltern:abstimmungen'))
    showToast(antworten ? 'Antwort gespeichert' : 'Antwort zurückgenommen', 'success')
  }

  return (
    <div className="space-y-4" data-eltern="abstimmungen">
      <div>
        <h1 className="text-navy font-bold text-xl flex items-center gap-2">
          <ListChecks size={20} className="text-teal-600" /> Abstimmungen
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Was die Einrichtung Sie fragt — zum Ankreuzen, eine Antwort je Kind.
        </p>
      </div>

      {fehler && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 text-sm text-gray-700 space-y-2" role="alert"
          data-eltern="abstimmungen-fehler">
          <p>{fehler}</p>
          {d && d.abstimmungen.length > 0 && (
            <p className="text-gray-500" data-eltern="abstimmungen-von-vorhin">
              Was hier steht, ist der Stand von vorhin. Ihre Kreuze bleiben stehen.
            </p>
          )}
          <button type="button" onClick={() => void laden()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">
            <RefreshCw size={14} /> Noch einmal versuchen
          </button>
        </div>
      )}

      {!fehler && !d && laedt && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <span className="inline-flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" /> Wird geladen …
          </span>
        </div>
      )}
      {!fehler && d && d.abstimmungen.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 text-sm text-gray-500" data-eltern="abstimmungen-leer">
          Im Augenblick fragt die Einrichtung nichts, das Ihr Kind betrifft.
        </div>
      )}

      {/* Auch unter einer Fehlermeldung: siehe `laden`. Nur „es wird nichts gefragt" steht dort nicht — das wäre eine Auskunft, die gerade niemand bestätigt. */}
      {d?.abstimmungen.map(a => (
        <section key={a.id} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3"
          data-eltern="abstimmung" data-abstimmung-id={a.id}>
          <div>
            <h2 className="font-bold text-navy break-words">{a.titel}</h2>
            <p className="mt-1">
              <span data-eltern="abstimmung-stand"
                className={`inline-block text-xs font-semibold rounded-full px-2 py-0.5 ${
                  a.offen ? 'bg-teal-50 text-teal-800' : 'bg-gray-100 text-gray-600'}`}>
                {a.offen
                  ? (a.bisTag === d.heute ? 'Antworten noch heute' : `Antworten bis ${tagInWorten(a.bisTag)}`)
                  : `Beendet am ${tagInWorten(a.bisTag)}`}
              </span>
            </p>
            {a.beschreibung && <p className="text-sm text-gray-700 mt-2 whitespace-pre-line break-words">{a.beschreibung}</p>}
          </div>

          {a.kinder.map(k => {
            const s = `${a.id}:${k.kindId}`
            const formular = a.offen && (!k.antwort || aendert[s])
            const kreuze = entwurf[s] ?? k.antwort ?? {}
            return (
              <div key={k.kindId} className="border-t border-gray-100 pt-3 space-y-2" data-eltern="abstimmung-kind" data-kind={k.kindId}>
                <p className="text-sm font-bold text-navy" data-eltern="abstimmung-fuer">Für {k.vorname}</p>

                {formular
                  ? (
                    <form className="space-y-3" onSubmit={e => {
                      e.preventDefault()
                      void senden(a, k, gestellteFragen(a.fragen, kreuze).wirksam)
                    }}>
                      <Antwortfelder fragen={a.fragen} antwort={kreuze} name={`a-${a.id}-${k.kindId}`} gesperrt={sendet === s}
                        onChange={antwort => { setMeldung(m => ohne(m, s)); setEntwurf(e => ({ ...e, [s]: antwort })) }} />
                      {meldung[s] && <p className="text-sm text-red-700" role="alert" data-eltern="antwort-fehler">{meldung[s]}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" loading={sendet === s} data-eltern="antwort-senden">
                          {k.antwort ? 'Änderung speichern' : 'Antwort senden'}
                        </Button>
                        {k.antwort && (
                          <Button type="button" variant="ghost" data-eltern="antwort-abbrechen"
                            onClick={() => { setAendert(x => ohne(x, s)); setEntwurf(e => ohne(e, s)); setMeldung(m => ohne(m, s)) }}>
                            Abbrechen
                          </Button>
                        )}
                      </div>
                    </form>
                  )
                  : (
                    <>
                      <AntwortInWorten fragen={a.fragen} antwort={k.antwort}
                        leer={a.offen ? 'Noch keine Antwort' : 'Für dieses Kind wurde nicht geantwortet.'} />
                      {k.antwort && <p className="text-xs text-gray-500" data-eltern="antwort-herkunft">{herkunft(k)}</p>}
                      {meldung[s] && <p className="text-sm text-red-700" role="alert" data-eltern="antwort-fehler">{meldung[s]}</p>}
                      {a.offen
                        ? weg === s
                          ? (
                            <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2"
                              role="alert" data-eltern="zuruecknehmen-frage">
                              <p>Die Antwort für {k.vorname} zurücknehmen? Sie können danach neu antworten, solange die Abstimmung läuft.</p>
                              <div className="flex flex-wrap gap-2">
                                <Button type="button" size="sm" variant="danger" loading={sendet === s} data-eltern="zuruecknehmen-ja"
                                  onClick={() => void senden(a, k, null)}>
                                  Zurücknehmen
                                </Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => setWeg('')}>Abbrechen</Button>
                              </div>
                            </div>
                          )
                          : (
                            <div className="flex flex-wrap gap-x-4 gap-y-1">
                              <button type="button" className="text-sm font-semibold text-teal-700 min-h-[44px]" data-eltern="antwort-aendern"
                                onClick={() => { setEntwurf(e => ohne(e, s)); setAendert(x => ({ ...x, [s]: true })) }}>
                                Ändern
                              </button>
                              <button type="button" className="text-sm font-semibold text-rose-700 min-h-[44px]" data-eltern="antwort-zuruecknehmen"
                                onClick={() => setWeg(s)}>
                                Antwort zurücknehmen
                              </button>
                            </div>
                          )
                        : (
                          <p className="text-xs text-gray-500" data-eltern="abstimmung-beendet">
                            Die Abstimmung ist beendet. Wenn sich noch etwas ändern soll, sagen Sie bitte in der Einrichtung Bescheid.
                          </p>
                        )}
                    </>
                  )}
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}
