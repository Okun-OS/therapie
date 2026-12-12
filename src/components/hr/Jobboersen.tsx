'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  RefreshCw, Loader2, ExternalLink, AlertTriangle, Check, Trash2, KeyRound,
} from 'lucide-react'

/**
 * §292 Die Jobbörsen: Schlüssel hinterlegen, Zahlen ansehen.
 *
 * WAS HIER STEHT UND WARUM IN DIESER REIHENFOLGE
 * Oben die Summe über alle Börsen — die Frage, die eine Personalleitung
 * wirklich hat, lautet nicht „wie viele Anzeigen laufen", sondern „bringt
 * das etwas". Darunter die einzelnen Anzeigen mit ihren fünf Zählern, und
 * ganz unten erst die Einrichtung. Wer die Schlüssel einmal eingetragen hat,
 * kommt nie wieder hin.
 *
 * WAS DIESE SEITE NICHT KANN
 * Anzeigen schalten. Die Schnittstellen der drei Anbieter lesen nur (siehe
 * `jobboerse.ts`). Das steht auch auf der Seite — eine Oberfläche, die
 * schweigt, wo etwas fehlt, lässt den Menschen suchen.
 */

interface BoersenStand {
  id: string
  name: string
  schluesselQuelle: string
  adresseGeprueft: boolean
  eingerichtet: boolean
  schluesselEnde: string | null
  accountName: string | null
  aktiv: boolean
  zuletztGeholt: string | null
  letzterFehler: string | null
}

interface Zaehler {
  eingeblendet: number; geoeffnet: number; gelesen: number
  begonnen: number; abgeschickt: number
}

interface AnzeigeZeile {
  id: string
  boersenName: string
  titel: string
  ort: string
  link: string | null
  laufzeitVon: string | null
  laufzeitBis: string | null
  kontoName: string
  stelleId: string | null
  zaehler: Zaehler
  quote: number
  laeuft: boolean
}

const ZAHL = (n: number) => n.toLocaleString('de-DE')

const TAG = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('de-DE')
}

export function Jobboersen() {
  const [boersen, setBoersen] = useState<BoersenStand[] | null>(null)
  const [anzeigen, setAnzeigen] = useState<AnzeigeZeile[]>([])
  const [summe, setSumme] = useState<(Zaehler & { quote: number }) | null>(null)
  const [laeuftAbgleich, setLaeuftAbgleich] = useState(false)
  const [meldung, setMeldung] = useState('')
  const [fehler, setFehler] = useState('')
  const [nurLaufende, setNurLaufende] = useState(false)
  const [eingabe, setEingabe] = useState<Record<string, string>>({})
  const [speichert, setSpeichert] = useState<string | null>(null)

  const laden = useCallback(async () => {
    try {
      const [b, a] = await Promise.all([
        fetch('/api/jobboersen').then(r => r.json()),
        fetch(`/api/jobboersen/anzeigen${nurLaufende ? '?nurLaufende=1' : ''}`)
          .then(r => r.json()),
      ])
      setBoersen(b.boersen ?? [])
      setAnzeigen(a.anzeigen ?? [])
      setSumme(a.summe ?? null)
    } catch {
      setFehler('Die Jobbörsen konnten nicht geladen werden.')
    }
  }, [nurLaufende])

  useEffect(() => { laden() }, [laden])

  async function schluesselSpeichern(id: string) {
    const wert = (eingabe[id] ?? '').trim()
    if (!wert) return
    setSpeichert(id); setFehler(''); setMeldung('')
    try {
      const r = await fetch('/api/jobboersen', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boerse: id, schluessel: wert }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setFehler(d.error ?? 'Das hat nicht geklappt.'); return }
      setEingabe(e => ({ ...e, [id]: '' }))
      setMeldung(`Gespeichert — Konto „${d.gewaehlt?.accountName ?? '?'}".`)
      await laden()
    } catch {
      setFehler('Kein Netz — der Schlüssel wurde nicht gespeichert.')
    } finally {
      setSpeichert(null)
    }
  }

  async function zugangEntfernen(id: string, name: string) {
    if (!window.confirm(
      `Zugang zu ${name} entfernen? Die abgerufenen Zahlen dieser Börse `
      + 'werden mit gelöscht — sie ließen sich ohne Schlüssel nicht mehr auffrischen.')) return
    setSpeichert(id)
    try {
      await fetch(`/api/jobboersen?boerse=${encodeURIComponent(id)}`, { method: 'DELETE' })
      await laden()
    } finally {
      setSpeichert(null)
    }
  }

  async function abgleichen() {
    setLaeuftAbgleich(true); setFehler(''); setMeldung('')
    try {
      const r = await fetch('/api/jobboersen/abgleich', { method: 'POST' })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setFehler(d.error ?? 'Der Abgleich ist fehlgeschlagen.'); return }
      const e = (d.ergebnisse ?? []) as Array<{ name: string; ok: boolean; anzeigen?: number; fehler?: string }>
      if (e.length === 0) {
        setMeldung(d.hinweis ?? 'Es ist keine Börse eingerichtet.')
      } else {
        setMeldung(e.map(x => x.ok
          ? `${x.name}: ${x.anzeigen} Anzeigen`
          : `${x.name}: ${x.fehler}`).join(' · '))
      }
      await laden()
    } catch {
      setFehler('Kein Netz — der Abgleich lief nicht.')
    } finally {
      setLaeuftAbgleich(false)
    }
  }

  if (!boersen) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 size={22} className="animate-spin text-gray-300" />
      </div>
    )
  }

  const eingerichtet = boersen.filter(b => b.eingerichtet)

  return (
    <div className="space-y-5">
      {/* Was die Schnittstellen können — und was nicht. */}
      <div className="rounded-2xl bg-blue-50 border border-blue-100 p-4">
        <p className="text-sm text-blue-900">
          Die Schnittstellen der drei Börsen holen <strong>veröffentlichte Anzeigen
          samt Tracking-Zahlen</strong>: wie oft eine Anzeige eingeblendet, geöffnet
          und gelesen wurde und wie viele Bewerbungen daraus entstanden sind.
        </p>
        <p className="text-xs text-blue-800/80 mt-2">
          Anzeigen <em>schalten</em> lässt sich darüber nicht — die Anbieter bieten
          dafür keinen Weg an. Geschaltet wird weiterhin im Kundenportal der Börse;
          hier steht, was dabei herauskommt.
        </p>
      </div>

      {/* Die Summe — die eigentliche Frage. */}
      {summe && anzeigen.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {([
            ['Eingeblendet', summe.eingeblendet],
            ['Geöffnet', summe.geoeffnet],
            ['Länger gelesen', summe.gelesen],
            ['Bewerbung begonnen', summe.begonnen],
            ['Abgeschickt', summe.abgeschickt],
          ] as const).map(([text, wert]) => (
            <div key={text} className="bg-white rounded-xl border border-gray-100 p-3">
              <p className="text-lg font-bold text-navy tabular-nums">{ZAHL(wert)}</p>
              <p className="text-[11px] text-gray-500 leading-tight mt-0.5">{text}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={abgleichen}
          disabled={laeuftAbgleich || eingerichtet.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-navy text-white
                     px-4 py-2 text-sm font-semibold disabled:opacity-40"
        >
          {laeuftAbgleich
            ? <Loader2 size={15} className="animate-spin" />
            : <RefreshCw size={15} />}
          Jetzt abgleichen
        </button>
        <label className="flex items-center gap-2 text-xs text-gray-600">
          <input
            type="checkbox"
            checked={nurLaufende}
            onChange={e => setNurLaufende(e.target.checked)}
            className="rounded border-gray-300"
          />
          Nur laufende Anzeigen
        </label>
      </div>

      {meldung && <p className="text-xs text-gray-600">{meldung}</p>}
      {fehler && (
        <p className="text-xs text-red-700 flex items-start gap-1.5">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" /> {fehler}
        </p>
      )}

      {/* Die Anzeigen */}
      {anzeigen.length === 0 ? (
        <p className="text-sm text-gray-400 py-6 text-center">
          {eingerichtet.length === 0
            ? 'Noch keine Börse eingerichtet — der Schlüssel steht weiter unten.'
            : 'Noch nichts abgerufen. „Jetzt abgleichen" holt die Anzeigen.'}
        </p>
      ) : (
        <div className="space-y-2">
          {anzeigen.map(a => (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy">{a.titel}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {a.boersenName}
                    {a.ort ? ` · ${a.ort}` : ''}
                    {' · '}
                    {TAG(a.laufzeitVon)} – {TAG(a.laufzeitBis)}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Konto {a.kontoName}
                    {a.stelleId
                      ? ' · einer eigenen Stelle zugeordnet'
                      : ' · keiner eigenen Stelle zugeordnet'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                    a.laeuft ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'}`}>
                    {a.laeuft ? 'läuft' : 'beendet'}
                  </span>
                  {a.link && (
                    <a
                      href={a.link} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-gray-100"
                      aria-label="Anzeige bei der Börse öffnen"
                    >
                      <ExternalLink size={14} className="text-gray-400" />
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3">
                {([
                  ['Eingeblendet', a.zaehler.eingeblendet],
                  ['Geöffnet', a.zaehler.geoeffnet],
                  ['Gelesen', a.zaehler.gelesen],
                  ['Begonnen', a.zaehler.begonnen],
                  ['Abgeschickt', a.zaehler.abgeschickt],
                ] as const).map(([text, wert]) => (
                  <div key={text} className="bg-gray-50 rounded-lg px-2 py-1.5">
                    <p className="text-sm font-bold text-navy tabular-nums">{ZAHL(wert)}</p>
                    <p className="text-[10px] text-gray-500 leading-tight">{text}</p>
                  </div>
                ))}
                <div className="bg-teal-50 rounded-lg px-2 py-1.5">
                  <p className="text-sm font-bold text-teal-800 tabular-nums">
                    {a.quote.toLocaleString('de-DE')} %
                  </p>
                  <p className="text-[10px] text-teal-700/80 leading-tight">
                    Bewerbungen je 100 Einblendungen
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Die Einrichtung — ganz unten, weil man sie einmal braucht. */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <p className="text-sm font-semibold text-navy flex items-center gap-2">
          <KeyRound size={15} className="text-gray-400" /> Zugänge
        </p>
        <p className="text-xs text-gray-500 mt-1">
          Den API-Schlüssel findest du im Kundenportal der jeweiligen Börse. Er wird
          verschlüsselt gespeichert und lässt sich hier nicht wieder anzeigen.
        </p>

        <div className="mt-3 space-y-3">
          {boersen.map(b => (
            <div key={b.id} className="border-t border-gray-50 pt-3 first:border-0 first:pt-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy">{b.name}</p>
                {b.eingerichtet && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <Check size={12} /> {b.schluesselEnde}
                    </span>
                    <button
                      onClick={() => zugangEntfernen(b.id, b.name)}
                      disabled={speichert === b.id}
                      className="p-1.5 rounded-lg hover:bg-red-50 disabled:opacity-40"
                      aria-label={`Zugang zu ${b.name} entfernen`}
                    >
                      <Trash2 size={13} className="text-red-500" />
                    </button>
                  </div>
                )}
              </div>

              {b.eingerichtet && (
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Konto {b.accountName ?? '?'}
                  {b.zuletztGeholt ? ` · zuletzt geholt ${TAG(b.zuletztGeholt)}` : ''}
                </p>
              )}
              {b.letzterFehler && (
                <p className="text-[11px] text-red-700 mt-1 flex items-start gap-1">
                  <AlertTriangle size={11} className="shrink-0 mt-0.5" /> {b.letzterFehler}
                </p>
              )}
              {/*
                §292 Dass die Adresse zweier Börsen nicht nachgelesen, sondern
                nach dem Muster der dritten gebildet ist, steht hier. Eine
                Vermutung, die wie eine Tatsache aussieht, kostet beim ersten
                Versuch einen Abend Fehlersuche.
              */}
              {!b.adresseGeprueft && !b.eingerichtet && (
                <p className="text-[11px] text-amber-700 mt-1">
                  Die Adresse dieser Schnittstelle konnte beim Einbau nicht
                  nachgelesen werden (die Dokumentation ist aus Deutschland heraus
                  erreichbar, von unserem Server nicht). Sollte der Schlüssel nicht
                  angenommen werden, liegt es vermutlich daran — bitte melden.
                </p>
              )}

              <div className="flex gap-2 mt-2">
                <input
                  type="password"
                  value={eingabe[b.id] ?? ''}
                  onChange={e => setEingabe(v => ({ ...v, [b.id]: e.target.value }))}
                  placeholder={b.eingerichtet ? 'Neuen Schlüssel eintragen' : 'API-Schlüssel'}
                  autoComplete="off"
                  className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
                <button
                  onClick={() => schluesselSpeichern(b.id)}
                  disabled={speichert === b.id || !(eingabe[b.id] ?? '').trim()}
                  className="rounded-xl bg-brand text-navy px-4 py-2 text-sm font-semibold
                             disabled:opacity-40 inline-flex items-center gap-2"
                >
                  {speichert === b.id && <Loader2 size={14} className="animate-spin" />}
                  Prüfen & speichern
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
