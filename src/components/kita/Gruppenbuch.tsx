'use client'

import { useEffect, useRef, useState } from 'react'
import {
  BookOpen, ChevronLeft, ChevronRight, Loader2, Lock, AlertTriangle, Check, Printer, CalendarOff,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Gescheitert } from './Gescheitert'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { GRUPPENBUCH, tagPlus, type Buchstand } from '@/lib/kita/gruppenbuch'

/**
 * §326 Das Gruppenbuch: ein Tag einer Gruppe — auch ein vergangener.
 *
 * EINE Ansicht für Leitung und Fachkraft, wie bei der Tagesliste (§302). Der
 * Unterschied liegt darin, WELCHE Gruppe sich öffnet und wie weit zurück: bei
 * der Fachkraft die Gruppe ihres heutigen Dienstes (keine `unitId`) und
 * vierzehn Tage, bei der Leitung die gewählte und so weit, wie es Namen gibt.
 * Die Schnittstelle entscheidet beides; diese Datei zeigt, was sie erlaubt.
 *
 * WAS HIER NICHT STEHT
 * Hinweise zu einem Kind, Abholberechtigte, der Grund einer Abmeldung. Wer
 * zurückblättert, braucht sie nicht — die Antwort enthält sie gar nicht.
 *
 * WARUM NICHT VON SELBST NEU GELADEN WIRD
 * Jedes Öffnen eines Tages steht im Zugriffsprotokoll. Geladen wird, wenn
 * jemand einen Tag wählt, und nach jeder eigenen Änderung.
 */

interface Aufenthalt {
  id: string; kommen: string; gehen: string | null
  kommenQuelle: string; gehenQuelle: string | null; bestaetigt: boolean
}
interface Kind {
  id: string; vorname: string; nachname: string
  stand: Buchstand
  /** `false`: gehört nach den heutigen Angaben nicht zur Gruppe, war an dem Tag aber hier gebucht. */
  gefuehrt: boolean
  nichtErschienen: boolean
  aufenthalte: Aufenthalt[]
}
interface Notiz {
  id: string; text: string | null; verfasser: string; verfasstAm: string; nachgetragen: boolean
  zurueckgezogen: { von: string; am: string } | null
  eigen: boolean; zurueckziehbar: boolean
}
interface Antwort {
  gruppe: { id: string; name: string }
  tag: string; heute: string; leitung: boolean; fruehestens: string
  darfSchreiben: boolean; darfBerichtigen: boolean
  ohneBetrieb: string | null; besetzungFest: boolean
  kinder: Kind[]
  zahlen: { gefuehrt: number; anwesend: number; abgemeldet: number; fehlt: number; ohneGehzeit: number; nurGemeldet: number; woanders: number }
  bestaetigt: { uhrzeit: string; anwesend: number } | null
  notizen: Notiz[]
}

/** Aus diesen Gründen ist das Buch für eine Fachkraft ZU — kein Fehler, sondern die Dienstbindung (§301). */
const ZU = ['kein_dienst', 'keine_gruppe', 'ausserhalb', 'nicht_eingestempelt']

const STAND: Record<Buchstand, { text: string; farbe: string }> = {
  da: { text: 'da', farbe: 'bg-teal-50 text-teal-700' },
  anwesend: { text: 'war da', farbe: 'bg-teal-50 text-teal-700' },
  ohne_gehzeit: { text: 'Gehzeit fehlt', farbe: 'bg-amber-50 text-amber-800' },
  gemeldet: { text: 'nur gemeldet', farbe: 'bg-amber-50 text-amber-800' },
  woanders: { text: 'andere Gruppe', farbe: 'bg-gray-100 text-gray-600' },
  abgemeldet: { text: 'abgemeldet', farbe: 'bg-gray-100 text-gray-600' },
  erwartet: { text: 'noch nicht da', farbe: 'bg-gray-100 text-navy' },
  fehlt: { text: 'nicht da', farbe: 'bg-gray-100 text-navy' },
  frei: { text: 'kein Betreuungstag', farbe: 'bg-gray-50 text-gray-400' },
}

const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const datumLang = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t)).toLocaleDateString('de-DE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
}
const uhrzeit = (iso: string) => new Date(iso).toLocaleTimeString('de-DE', {
  hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
const tagVon = (iso: string) => new Date(iso).toLocaleDateString('de-DE', {
  day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin',
})
/** Was neben der Uhrzeit eines Aufenthalts steht: woher er kommt und was an ihm fehlt. */
function zusatz(a: Aufenthalt, vergangen: boolean): string[] {
  const z: string[] = []
  if (a.kommenQuelle === 'nachtrag') z.push('nachgetragen')
  else if (a.kommenQuelle === 'tuer') z.push('am Türschild gemeldet')
  else if (a.kommenQuelle === 'eltern') z.push('von den Eltern gemeldet')
  // §392 Ein Chip, am Tablet der Gruppe vorgehalten.
  else if (a.kommenQuelle === 'chip') z.push('mit dem Chip gemeldet')
  // Heute kann die Gruppe noch bestätigen (in der Tagesliste) — an einem vergangenen Tag hat sie es nie getan.
  if (!a.bestaetigt) z.push(vergangen ? 'nie bestätigt' : 'noch nicht bestätigt')
  else if (!a.gehen && vergangen) z.push('Gehzeit fehlt')
  return z
}

type Formular =
  | { art: 'berichtigen'; aufenthaltId: string }
  /** Eine Meldung der Eltern, die nie jemand bestätigt hat: War das Kind da oder nicht? */
  | { art: 'klaeren'; aufenthaltId: string }
  | { art: 'nachtragen'; kindId: string }

export function Gruppenbuch({ unitId }: {
  /** Leitung: die Gruppe. Fachkraft: leer — der Dienstplan bestimmt sie. */
  unitId?: string
}) {
  /** Der gewählte Tag — `null`: heute. */
  const [wahl, setWahl] = useState<string | null>(null)
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [zu, setZu] = useState('')
  const [versuch, setVersuch] = useState(0)

  const [formular, setFormular] = useState<Formular | null>(null)
  const [kommen, setKommen] = useState('')
  const [gehen, setGehen] = useState('')
  const [grund, setGrund] = useState('')
  const [formFehler, setFormFehler] = useState('')
  const [arbeitet, setArbeitet] = useState(false)

  const [text, setText] = useState('')
  const [notizFehler, setNotizFehler] = useState('')
  /** Die Rückfrage des Servers: In der Notiz steht der Nachname eines Kindes. */
  const [nameImText, setNameImText] = useState('')
  const [rueckzug, setRueckzug] = useState<string | null>(null)
  const [rueckzugGrund, setRueckzugGrund] = useState('')
  const [rueckzugFehler, setRueckzugFehler] = useState('')

  // Die jeweils LETZTE Anfrage zählt (§318).
  const laufend = useRef(0)
  useEffect(() => {
    const nummer = ++laufend.current
    setFehler(''); setZu('')
    const frage = new URLSearchParams()
    if (unitId) frage.set('unitId', unitId)
    if (wahl) frage.set('tag', wahl)
    fetch(`/api/kita/gruppenbuch?${frage}`)
      .then(async r => ({ ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, status: 0, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (r.ok) { setD(r.body as Antwort); return }
        if (r.status === 403 && ZU.includes(String(r.body.grund))) {
          // Was eben noch offen war, ist jetzt zu (der Dienst ist vorbei, das Ausstempeln ist gebucht): Der
          // geladene Tag geht mit. Sonst stünde er beim „Erneut prüfen" für einen Augenblick wieder da.
          setD(null)
          setZu(fehlertext(r.body, 'Das Gruppenbuch öffnet sich im Dienst.'))
          return
        }
        setFehler(fehlertext(r.body, 'Das Gruppenbuch konnte nicht geladen werden.'))
      })
  }, [unitId, wahl, versuch])

  // Ein anderer Tag, eine andere Gruppe: Was halb ausgefüllt war, gehörte zum vorigen.
  useEffect(() => {
    setFormular(null); setFormFehler('')
    setText(''); setNotizFehler(''); setNameImText('')
    setRueckzug(null); setRueckzugGrund(''); setRueckzugFehler('')
  }, [unitId, wahl])

  const neuLaden = () => setVersuch(n => n + 1)
  const senden = async (pfad: string, methode: 'POST' | 'PATCH' | 'DELETE', daten: Record<string, unknown>) => {
    setArbeitet(true)
    try {
      const r = await fetch(pfad, {
        method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
      })
      return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      return { ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }
    } finally {
      setArbeitet(false)
    }
  }

  // ── Geschlossen: die Fachkraft außerhalb ihres Dienstes ────────────────────
  if (zu) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-3" data-kita="buch-zu">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <Lock size={18} className="text-gray-500" />
        </div>
        <div>
          <p className="font-bold text-navy">Das Gruppenbuch ist geschlossen</p>
          <p className="text-sm text-gray-600 mt-1">{zu}</p>
          <button type="button" className="mt-2 text-sm font-semibold text-teal-700 underline" onClick={neuLaden}>
            Erneut prüfen
          </button>
        </div>
      </div>
    )
  }

  // Gezeigt wird nur, was zur Auswahl gehört (§318).
  const passt = !!d && (!unitId || d.gruppe.id === unitId) && d.tag === (wahl ?? d.heute)
  const heute = d?.heute ?? null
  const tag = wahl ?? heute
  const vergangen = !!d && passt && d.tag < d.heute
  const zurueck = !!d && !!tag && tag > d.fruehestens
  const vor = !!heute && !!tag && tag < heute

  const gehe = (ziel: string) => {
    if (!d) return
    // Außerhalb dessen, was das Buch öffnet, gibt es nichts zu wählen — das Feld springt zurück.
    if (ziel < d.fruehestens || ziel > d.heute) return
    setWahl(ziel === d.heute ? null : ziel)
  }

  const berichtigungSenden = async (a: Aufenthalt, entfernen: boolean, bestaetigen = false) => {
    setFormFehler('')
    const r = await senden(`/api/kita/aufenthalt/${a.id}`, entfernen ? 'DELETE' : 'PATCH',
      entfernen ? { grund } : { kommen, gehen: gehen || null, grund, ...(bestaetigen ? { bestaetigen: true } : {}) })
    if (!r.ok) { setFormFehler(fehlertext(r.body, 'Das hat nicht geklappt.')); return }
    setFormular(null)
    neuLaden()
  }
  const nachtragSenden = async (kindId: string) => {
    if (!d) return
    setFormFehler('')
    const r = await senden('/api/kita/aufenthalt/nachtrag', 'POST', { kindId, tag: d.tag, kommen, gehen, grund })
    if (!r.ok) { setFormFehler(fehlertext(r.body, 'Das hat nicht geklappt.')); return }
    setFormular(null)
    neuLaden()
  }
  const notizSenden = async (trotzdem: boolean) => {
    if (!d) return
    setNotizFehler('')
    const r = await senden('/api/kita/gruppenbuch', 'POST', {
      unitId: d.gruppe.id, tag: d.tag, text, ...(trotzdem ? { trotzdem: true } : {}),
    })
    if (!r.ok) {
      if (r.body.grund === 'name_im_text') setNameImText(fehlertext(r.body, 'In der Notiz steht der Name eines Kindes.'))
      else { setNameImText(''); setNotizFehler(fehlertext(r.body, 'Die Notiz konnte nicht gespeichert werden.')) }
      return
    }
    setText(''); setNameImText('')
    neuLaden()
  }
  const rueckzugSenden = async (n: Notiz) => {
    if (!d) return
    setRueckzugFehler('')
    const r = await senden(`/api/kita/gruppenbuch/${n.id}`, 'DELETE', d.leitung ? { grund: rueckzugGrund } : {})
    if (!r.ok) { setRueckzugFehler(fehlertext(r.body, 'Das hat nicht geklappt.')); return }
    setRueckzug(null); setRueckzugGrund('')
    neuLaden()
  }

  const zeitfelder = (
    <div className="grid grid-cols-2 gap-2">
      <label className="text-xs text-gray-500">Gekommen
        <input type="time" name="buch-kommen" value={kommen} onChange={e => setKommen(e.target.value)}
          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
      </label>
      <label className="text-xs text-gray-500">Gegangen
        <input type="time" name="buch-gehen" value={gehen} onChange={e => setGehen(e.target.value)}
          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
      </label>
    </div>
  )
  const grundfeld = (frage: string, beispiel: string) => (
    <label className="block text-xs text-gray-500">{frage}
      <input name="buch-grund" value={grund} onChange={e => setGrund(e.target.value)} placeholder={beispiel} maxLength={300}
        className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
    </label>
  )
  /** §325 Die Besetzung dieses Tages steht schon fest — das soll wissen, wer hier etwas ändert. */
  const festHinweis = d?.besetzungFest ? (
    <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5" data-kita="buch-besetzung-fest">
      Die Besetzung dieses Tages ist im Rückblick festgeschrieben. Die Änderung gilt für die Anwesenheit und die
      Belegung — die Besetzung im Rückblick ändert sich nicht mehr.
    </p>
  ) : null

  return (
    <div className="space-y-3" data-kita="gruppenbuch" data-buch-tag={passt ? d.tag : ''} data-buch-gruppe={passt ? d.gruppe.id : ''}>
      {/* ── Der Tag ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <BookOpen size={20} className="text-teal-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-navy truncate" data-kita="buch-gruppe">
              Gruppenbuch{d && (!unitId || d.gruppe.id === unitId) ? ` · ${d.gruppe.name}` : ''}
            </p>
            <p className="text-sm text-gray-600" data-kita="buch-datum">{tag ? datumLang(tag) : ' '}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Einen Tag zurück" data-kita="buch-zurueck" disabled={!zurueck}
            onClick={() => tag && gehe(tagPlus(tag, -1))}
            className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-navy disabled:opacity-40">
            <ChevronLeft size={18} />
          </button>
          <input type="date" name="buch-tag" aria-label="Tag" value={tag ?? ''} min={d?.fruehestens} max={heute ?? undefined}
            disabled={!d} onChange={e => e.target.value && gehe(e.target.value)}
            className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white tabular-nums" />
          <button type="button" aria-label="Einen Tag weiter" data-kita="buch-vor" disabled={!vor}
            onClick={() => tag && gehe(tagPlus(tag, 1))}
            className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-navy disabled:opacity-40">
            <ChevronRight size={18} />
          </button>
          {wahl && (
            <button type="button" data-kita="buch-heute" onClick={() => setWahl(null)}
              className="h-10 px-3 rounded-xl border border-gray-200 text-sm font-semibold text-navy">
              Heute
            </button>
          )}
          {d && passt && d.leitung && (
            <a href={`/gruppenbuch/${d.gruppe.id}/${d.tag.slice(0, 7)}`} target="_blank" rel="noreferrer" data-kita="buch-monatsblatt"
              className="h-10 px-3 rounded-xl border border-gray-200 text-sm font-semibold text-navy inline-flex items-center gap-2 sm:ml-auto">
              <Printer size={15} /> Monatsblatt
            </a>
          )}
        </div>
        {d && (
          <p className="text-[11px] text-gray-400" data-kita="buch-reichweite">
            {d.leitung
              ? `Zurück bis zum ${datumKurz(d.fruehestens)} — davor sind nach Ablauf der Aufbewahrungsfrist nur noch Zahlen gespeichert.`
              : `Im Dienst lässt sich ${GRUPPENBUCH.tageZurueckFachkraft} Tage zurücklesen, bis zum ${datumKurz(d.fruehestens)}.`}
          </p>
        )}
      </div>

      {fehler ? (
        <Gescheitert name="gruppenbuch" text={fehler} nochmal={neuLaden} />
      ) : !passt ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="buch-laedt">
          <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Das Gruppenbuch wird aufgeschlagen …</span>
        </div>
      ) : (
        <>
          {d.ohneBetrieb && (
            <p className="text-sm text-gray-700 rounded-2xl bg-gray-50 border border-gray-200 px-4 py-3 flex items-start gap-2" data-kita="buch-ohne-betrieb">
              <CalendarOff size={16} className="shrink-0 mt-0.5 text-gray-500" />
              <span>An diesem Tag war das Haus nicht offen: {d.ohneBetrieb}. Niemand wurde erwartet.</span>
            </p>
          )}

          {/* ── Die Zahlen ── */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2.5">
            <div className="grid grid-cols-3 gap-2 text-center">
              {([
                ['anwesend', d.zahlen.anwesend, 'anwesend', 'text-teal-700 bg-teal-50'],
                ['abgemeldet', d.zahlen.abgemeldet, 'abgemeldet', 'text-gray-600 bg-gray-50'],
                ['fehlt', d.zahlen.fehlt, vergangen ? 'nicht da' : 'noch nicht da', 'text-navy bg-gray-50'],
              ] as const).map(([kennung, zahl, wort, farbe]) => (
                <div key={kennung} className={`rounded-xl py-2 ${farbe}`}>
                  <p className="text-xl font-bold tabular-nums" data-kita={`buch-zahl-${kennung}`}>{zahl}</p>
                  <p className="text-[11px]">{wort}</p>
                </div>
              ))}
            </div>
            {(d.zahlen.ohneGehzeit > 0 || d.zahlen.nurGemeldet > 0) && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2" data-kita="buch-offen">
                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>
                  {/*
                    Je Sache ein Satz, und in ihm, was sich damit tun lässt. Zuerst stand am Ende „Beides lässt
                    sich unten berichtigen" — auch wenn nur EINES offen war, und für die Meldung der Eltern
                    stimmte es gar nicht: „Berichtigen" änderte ihre Uhrzeit, bestätigt war sie danach so wenig
                    wie vorher. Gesehen auf dem Bildschirmfoto.
                  */}
                  {[
                    d.zahlen.ohneGehzeit > 0
                      ? `Bei ${d.zahlen.ohneGehzeit === 1 ? 'einem Kind' : `${d.zahlen.ohneGehzeit} Kindern`} fehlt die Gehzeit`
                        + (d.darfBerichtigen ? ' — unter „Berichtigen" lässt sie sich eintragen.' : '.') : null,
                    d.zahlen.nurGemeldet > 0
                      ? `${d.zahlen.nurGemeldet === 1 ? 'Ein Kind ist' : `${d.zahlen.nurGemeldet} Kinder sind`} von den Eltern gemeldet und von der Gruppe `
                        + `${vergangen ? 'nie' : 'noch nicht'} bestätigt — das zählt nicht als anwesend`
                        + (d.darfBerichtigen && vergangen ? ', bis es unter „Klären" entschieden ist.' : '.') : null,
                  ].filter(Boolean).join(' ')}
                </span>
              </p>
            )}
            <p className="text-[11px] text-gray-400" data-kita="buch-durchgezaehlt">
              {d.bestaetigt
                ? <><Check size={11} className="inline -mt-0.5 text-teal-700" /> Zuletzt durchgezählt um {d.bestaetigt.uhrzeit} mit {d.bestaetigt.anwesend === 1 ? 'einem Kind' : `${d.bestaetigt.anwesend} Kindern`}.</>
                : vergangen ? 'An diesem Tag wurde nicht durchgezählt.' : 'Heute noch nicht durchgezählt.'}
            </p>
          </div>

          {/* ── Die Kinder ── */}
          {d.kinder.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="buch-leer">
              An diesem Tag stand kein Kind im Buch dieser Gruppe.
            </div>
          ) : (
            <ul className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100" data-kita="buch-kinder">
              {d.kinder.map(k => (
                <li key={k.id} className="p-3.5 space-y-2" data-buch-kind={k.id} data-stand={k.stand}>
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy">{k.vorname} {k.nachname}</p>
                      {k.aufenthalte.map(a => (
                        <p key={a.id} className="text-sm text-gray-700 flex flex-wrap items-baseline gap-x-2" data-aufenthalt={a.id}>
                          <span className="tabular-nums whitespace-nowrap">
                            {a.kommen}–{a.gehen ?? (a.bestaetigt && !vergangen ? 'noch da' : '?')}
                          </span>
                          {zusatz(a, vergangen).map(z => <span key={z} className="text-xs text-gray-500">· {z}</span>)}
                          {d.darfBerichtigen && a.bestaetigt && !(formular?.art === 'berichtigen' && formular.aufenthaltId === a.id) && (
                            <button type="button" className="text-xs text-teal-700 font-semibold underline" data-kita="buch-berichtigen"
                              onClick={() => {
                                setFormular({ art: 'berichtigen', aufenthaltId: a.id })
                                setKommen(a.kommen); setGehen(a.gehen ?? ''); setGrund(''); setFormFehler('')
                              }}>
                              Berichtigen
                            </button>
                          )}
                          {/* Heute bestätigt oder verwirft die Gruppe eine Meldung in der Tagesliste — hier erst danach. */}
                          {d.darfBerichtigen && !a.bestaetigt && vergangen && !(formular?.art === 'klaeren' && formular.aufenthaltId === a.id) && (
                            <button type="button" className="text-xs text-teal-700 font-semibold underline" data-kita="buch-klaeren"
                              onClick={() => {
                                setFormular({ art: 'klaeren', aufenthaltId: a.id })
                                setKommen(a.kommen); setGehen(''); setGrund(''); setFormFehler('')
                              }}>
                              Klären
                            </button>
                          )}
                        </p>
                      ))}
                      {!k.gefuehrt && (
                        <p className="text-xs text-gray-500">
                          Gehört nach den heutigen Angaben nicht zu dieser Gruppe — war an dem Tag hier gebucht.
                        </p>
                      )}
                      {k.stand === 'woanders' && (
                        <p className="text-xs text-gray-500">An dem Tag in einer anderen Gruppe gebucht.</p>
                      )}
                      {k.stand === 'fehlt' && k.nichtErschienen && (
                        <p className="text-xs text-gray-500">Als nicht erschienen gemeldet.</p>
                      )}
                      {d.darfBerichtigen && vergangen && k.gefuehrt && !(formular?.art === 'nachtragen' && formular.kindId === k.id) && (
                        <button type="button" className="mt-0.5 text-xs text-gray-500 underline" data-kita="buch-nachtragen"
                          onClick={() => {
                            setFormular({ art: 'nachtragen', kindId: k.id })
                            setKommen(''); setGehen(''); setGrund(''); setFormFehler('')
                          }}>
                          Aufenthalt nachtragen
                        </button>
                      )}
                    </div>
                    <span className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-lg ${STAND[k.stand].farbe}`} data-kita="buch-stand">
                      {STAND[k.stand].text}
                    </span>
                  </div>

                  {k.aufenthalte.filter(a => formular?.art === 'berichtigen' && formular.aufenthaltId === a.id).map(a => (
                    <div key={a.id} className="space-y-2 bg-gray-50 rounded-xl border border-gray-200 p-3" data-kita="buch-berichtigung">
                      {zeitfelder}
                      {grundfeld('Warum wird berichtigt?', 'z. B. Gehzeit vergessen, laut Vater 15:30')}
                      {festHinweis}
                      {formFehler && <p className="text-xs text-red-700" data-kita="buch-formular-fehler" role="alert">{formFehler}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" className="flex-1" disabled={arbeitet} data-kita="buch-speichern"
                          onClick={() => berichtigungSenden(a, false)}>Speichern</Button>
                        <Button size="sm" variant="ghost" className="border border-gray-200" disabled={arbeitet} data-kita="buch-entfernen"
                          onClick={() => berichtigungSenden(a, true)}>Aufenthalt entfernen</Button>
                        <Button size="sm" variant="ghost" data-kita="buch-abbrechen" onClick={() => setFormular(null)}>Abbrechen</Button>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Die Begründung, der alte und der neue Stand stehen danach im Protokoll.
                      </p>
                    </div>
                  ))}

                  {k.aufenthalte.filter(a => formular?.art === 'klaeren' && formular.aufenthaltId === a.id).map(a => (
                    <div key={a.id} className="space-y-2 bg-gray-50 rounded-xl border border-gray-200 p-3" data-kita="buch-klaerung">
                      <p className="text-xs text-gray-600">
                        Die Eltern haben {k.vorname} um {a.kommen} gemeldet, die Gruppe hat es nie bestätigt. War {k.vorname} an dem Tag da?
                      </p>
                      {zeitfelder}
                      {grundfeld('Woher ist das bekannt?', 'z. B. laut Gruppenzettel da, abgeholt um 15:00')}
                      {festHinweis}
                      {formFehler && <p className="text-xs text-red-700" data-kita="buch-formular-fehler" role="alert">{formFehler}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" className="flex-1" disabled={arbeitet} data-kita="buch-bestaetigen"
                          onClick={() => berichtigungSenden(a, false, true)}>War da — bestätigen</Button>
                        <Button size="sm" variant="ghost" className="border border-gray-200" disabled={arbeitet} data-kita="buch-meldung-entfernen"
                          onClick={() => berichtigungSenden(a, true)}>War nicht da — Meldung entfernen</Button>
                        <Button size="sm" variant="ghost" data-kita="buch-abbrechen" onClick={() => setFormular(null)}>Abbrechen</Button>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Bestätigt zählt der Aufenthalt zur Belegung. Die Begründung steht in beiden Fällen im Protokoll.
                      </p>
                    </div>
                  ))}

                  {formular?.art === 'nachtragen' && formular.kindId === k.id && (
                    <div className="space-y-2 bg-gray-50 rounded-xl border border-gray-200 p-3" data-kita="buch-nachtrag">
                      <p className="text-xs text-gray-600">
                        {k.vorname} war am {datumKurz(d.tag)} da, und niemand hat es gebucht? Dann lässt es sich nachtragen.
                      </p>
                      {zeitfelder}
                      {grundfeld('Warum wird nachgetragen?', 'z. B. Tablet war aus, laut Gruppenzettel da')}
                      {festHinweis}
                      {formFehler && <p className="text-xs text-red-700" data-kita="buch-formular-fehler" role="alert">{formFehler}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" className="flex-1" disabled={arbeitet} data-kita="buch-nachtrag-speichern"
                          onClick={() => nachtragSenden(k.id)}>Nachtragen</Button>
                        <Button size="sm" variant="ghost" data-kita="buch-abbrechen" onClick={() => setFormular(null)}>Abbrechen</Button>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Am Aufenthalt steht danach, dass er nachgetragen ist — und im Protokoll, von wem und warum.
                      </p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* ── Die Notizen ── */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3" data-kita="buch-notizen">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notizen zum Tag</p>
            {d.notizen.length === 0 && (
              <p className="text-sm text-gray-500" data-kita="buch-keine-notiz">Zu diesem Tag steht nichts im Gruppenbuch.</p>
            )}
            <ul className="space-y-2.5">
              {d.notizen.map(n => (
                <li key={n.id} className="text-sm" data-notiz={n.id} data-zurueckgezogen={n.zurueckgezogen ? '1' : '0'}>
                  {n.zurueckgezogen ? (
                    <p className="text-gray-400 italic">
                      Zurückgezogen von {n.zurueckgezogen.von} am {tagVon(n.zurueckgezogen.am)} um {uhrzeit(n.zurueckgezogen.am)} — der Text ist gelöscht.
                    </p>
                  ) : (
                    <p className="text-navy whitespace-pre-wrap break-words" data-kita="buch-notiztext">{n.text}</p>
                  )}
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {n.verfasser}, {n.nachgetragen ? `nachgetragen am ${tagVon(n.verfasstAm)} um ${uhrzeit(n.verfasstAm)}` : `${uhrzeit(n.verfasstAm)} Uhr`}
                    {n.zurueckziehbar && rueckzug !== n.id && (
                      <>
                        {' · '}
                        <button type="button" className="font-semibold text-teal-700 underline" data-kita="buch-notiz-zurueckziehen"
                          onClick={() => { setRueckzug(n.id); setRueckzugGrund(''); setRueckzugFehler('') }}>
                          Zurückziehen
                        </button>
                      </>
                    )}
                  </p>
                  {rueckzug === n.id && (
                    <div className="mt-2 space-y-2 bg-gray-50 rounded-xl border border-gray-200 p-3" data-kita="buch-rueckzug">
                      <p className="text-xs text-gray-600">
                        Der Text wird gelöscht. Stehen bleibt, dass hier eine Notiz stand, wer sie geschrieben und wer sie zurückgezogen hat.
                      </p>
                      {d.leitung && (
                        <label className="block text-xs text-gray-500">Warum wird die Notiz zurückgezogen?
                          <input name="buch-rueckzug-grund" value={rueckzugGrund} onChange={e => setRueckzugGrund(e.target.value)} maxLength={300}
                            placeholder="z. B. nennt ein Kind beim Namen"
                            className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                        </label>
                      )}
                      {rueckzugFehler && <p className="text-xs text-red-700" data-kita="buch-rueckzug-fehler" role="alert">{rueckzugFehler}</p>}
                      <div className="flex gap-2">
                        <Button size="sm" disabled={arbeitet} data-kita="buch-rueckzug-senden" onClick={() => rueckzugSenden(n)}>Zurückziehen</Button>
                        <Button size="sm" variant="ghost" onClick={() => setRueckzug(null)}>Abbrechen</Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {d.darfSchreiben ? (
              <div className="space-y-2 border-t border-gray-100 pt-3">
                <label className="block text-xs text-gray-500">
                  {vergangen ? `Eine Notiz zum ${datumKurz(d.tag)} nachtragen` : 'Eine Notiz zum heutigen Tag'}
                  <textarea name="buch-notiz" value={text} rows={3} maxLength={GRUPPENBUCH.text.bis}
                    onChange={e => { setText(e.target.value); setNameImText(''); setNotizFehler('') }}
                    placeholder="z. B. Ausflug zum Spielplatz, zurück um 11:30. Rauchmelder im Flur piept."
                    className="mt-1 w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-navy" />
                </label>
                <p className="text-[11px] text-gray-400">
                  Zur Gruppe und zum Tag — nichts über ein einzelnes Kind. Was ein Kind betrifft, gehört in seine Akte.
                  {text.length > GRUPPENBUCH.text.bis - 200 && ` Noch ${GRUPPENBUCH.text.bis - text.length} Zeichen.`}
                </p>
                {nameImText && (
                  <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 space-y-2" data-kita="buch-name-im-text" role="alert">
                    <p>{nameImText}</p>
                    <Button size="sm" variant="ghost" className="border border-amber-300 bg-white text-amber-900" disabled={arbeitet}
                      data-kita="buch-trotzdem" onClick={() => notizSenden(true)}>
                      Trotzdem speichern
                    </Button>
                  </div>
                )}
                {notizFehler && <p className="text-xs text-red-700" data-kita="buch-notiz-fehler" role="alert">{notizFehler}</p>}
                <Button size="sm" disabled={arbeitet || text.trim().length < GRUPPENBUCH.text.von} data-kita="buch-notiz-speichern"
                  onClick={() => notizSenden(false)}>
                  Notiz speichern
                </Button>
              </div>
            ) : (
              <p className="text-xs text-gray-500 border-t border-gray-100 pt-3" data-kita="buch-nicht-schreiben">
                {d.leitung
                  ? 'Eine Notiz lässt sich im laufenden und im vergangenen Monat nachtragen. Dieser Tag liegt weiter zurück.'
                  : 'Notizen schreibt die Gruppe für heute. Für einen vergangenen Tag trägt die Leitung nach.'}
              </p>
            )}
          </div>

          <div className="text-[11px] text-gray-400 space-y-1 px-1" data-kita="buch-hinweise">
            <p>
              Ob ein Tag ein Betreuungstag war, richtet sich nach den Betreuungszeiten, die an dem Tag galten (soweit
              ihre Änderung in der Kinderakte eingetragen ist) — ohne eingetragene Zeiten gilt Montag bis Freitag.
            </p>
            <p>
              Hier stehen keine Hinweise zu einem Kind, keine Abholberechtigten und kein Grund einer Abmeldung.
              Jedes Öffnen eines Tages steht im Zugriffsprotokoll.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
