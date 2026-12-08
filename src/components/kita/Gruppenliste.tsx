'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Lock, RefreshCw, LogIn, LogOut, Phone, AlertTriangle, Check, Undo2,
  CalendarOff, Loader2, DoorOpen, ShieldAlert, Users,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

/**
 * §302 Die Tagesliste einer Gruppe — für die Fachkraft am Telefon und für
 * die Leitung am Rechner.
 *
 * EINE Ansicht für beide, weil beide dieselbe Frage stellen: Wer ist da?
 * Der Unterschied liegt allein darin, WELCHE Gruppe sich öffnet — bei der
 * Fachkraft entscheidet das der Dienstplan (keine `unitId`), bei der Leitung
 * wählt sie selbst. Die Schnittstelle prüft beides; diese Datei zeigt nur.
 *
 * WARUM NICHT STÄNDIG NEU GELADEN WIRD
 * Jeder Abruf der Liste steht im Zugriffsprotokoll. Ein Bildschirm, der
 * alle dreißig Sekunden nachlädt, schriebe am Tag tausend Zeilen, in denen
 * der eine Abruf untergeht, auf den es ankäme. Geladen wird beim Öffnen,
 * nach jeder eigenen Buchung, beim Zurückkehren in die App und auf
 * Knopfdruck — und oben steht, von wann der Stand ist.
 */

type Stand = 'da' | 'gegangen' | 'abgemeldet' | 'erwartet'

interface Listenkind {
  id: string
  vorname: string
  nachname: string
  stand: Stand
  vereinbart: boolean
  betreuung: { von: string; bis: string } | null
  aufenthalte: {
    id: string; kommen: string; gehen: string | null; abgeholtVon: string | null
  }[]
  abgemeldet: { id: string; von: string; bis: string; grund: string | null } | null
  hinweis: string | null
  abholer: { id: string; name: string; verhaeltnis: string | null; sorgeberechtigt: boolean }[]
}

interface Liste {
  gruppe: { id: string; name: string }
  weg: 'dienst' | 'notausgang' | 'leitung'
  tag: string
  jetzt: string
  kinder: Listenkind[]
  zahlen: { gesamt: number; da: number; gegangen: number; abgemeldet: number; erwartet: number }
  bestaetigt: { uhrzeit: string; anwesend: number } | null
}

interface Zu {
  text: string
  grund?: string
  notausgangMoeglich: boolean
}

interface Kontakt {
  id: string; name: string | null; verhaeltnis: string | null; telefon: string | null
  sorgeberechtigt: boolean; notfallkontakt: boolean; darfHeuteAbholen: boolean
}

const datumKurz = (iso: string) => {
  const [j, m, t] = iso.split('-')
  return t && m ? `${t}.${m}.${j}` : iso
}
const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** Die Reihenfolge der Abschnitte — das, was Handeln verlangt, steht oben. */
const ABSCHNITTE: { stand: Stand; titel: string }[] = [
  { stand: 'erwartet', titel: 'Noch nicht da' },
  { stand: 'da', titel: 'Da' },
  { stand: 'abgemeldet', titel: 'Abgemeldet' },
  { stand: 'gegangen', titel: 'Gegangen' },
]

export function Gruppenliste({ unitId, onAenderung }: {
  /** Leitung: die Gruppe. Fachkraft: leer — der Dienstplan bestimmt sie. */
  unitId?: string
  /** Die Übersicht der Leitung zählt mit und will wissen, wenn sich etwas ändert. */
  onAenderung?: () => void
}) {
  const [liste, setListe] = useState<Liste | null>(null)
  const [zu, setZu] = useState<Zu | null>(null)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(true)
  /** Hat die Fachkraft den Notausgang ausdrücklich gewählt? Gilt dann für alles Weitere. */
  const [notausgang, setNotausgang] = useState(false)
  const [gewaehlt, setGewaehlt] = useState<string | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  const [meldung, setMeldung] = useState('')
  const notausgangRef = useRef(false)
  notausgangRef.current = notausgang

  const laden = useCallback(async (mitNotausgang = notausgangRef.current) => {
    setLaedt(true)
    setFehler('')
    try {
      const frage = new URLSearchParams()
      if (unitId) frage.set('unitId', unitId)
      if (mitNotausgang) frage.set('notausgang', '1')
      const r = await fetch(`/api/kita/gruppe?${frage}`)
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        setListe(d)
        setZu(null)
      } else if (r.status === 403 && d.grund) {
        setListe(null)
        setZu({ text: d.error, grund: d.grund, notausgangMoeglich: !!d.notausgangMoeglich })
      } else {
        setListe(null)
        setZu(null)
        setFehler(d.error ?? 'Die Liste konnte nicht geladen werden.')
      }
    } catch {
      setFehler('Keine Verbindung. Die Liste konnte nicht geladen werden.')
    } finally {
      setLaedt(false)
    }
  }, [unitId])

  useEffect(() => { void laden() }, [laden])

  // Zurück in der App: Der Stand von vorhin gilt nicht mehr.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [laden])

  const senden = async (
    pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>,
  ): Promise<{ ok: boolean; body: Record<string, unknown> }> => {
    setArbeitet(true)
    setMeldung('')
    try {
      const r = await fetch(pfad, {
        method: methode,
        headers: { 'Content-Type': 'application/json' },
        body: daten ? JSON.stringify({ ...daten, ...(notausgang ? { notausgang: true } : {}) }) : undefined,
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) setMeldung(body.error ?? 'Das hat nicht geklappt.')
      await laden()
      onAenderung?.()
      return { ok: r.ok, body }
    } catch {
      setMeldung('Keine Verbindung — nichts wurde gebucht.')
      return { ok: false, body: {} }
    } finally {
      setArbeitet(false)
    }
  }

  // ── Geschlossen ──────────────────────────────────────────────────────────
  if (zu) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="zu">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
            <Lock size={18} className="text-gray-500" />
          </div>
          <div>
            <p className="font-bold text-navy">Die Gruppenliste ist geschlossen</p>
            <p className="text-sm text-gray-600 mt-1" data-kita="grund">{zu.text}</p>
          </div>
        </div>

        {zu.grund === 'nicht_eingestempelt' && (
          <a href="/employee/time-tracking"
            className="flex items-center justify-center gap-2 h-12 rounded-xl bg-brand text-navy font-semibold text-sm">
            Zur Stempeluhr
          </a>
        )}

        {zu.notausgangMoeglich && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5">
            <p className="text-xs text-amber-900 flex items-start gap-2">
              <ShieldAlert size={14} className="shrink-0 mt-0.5" />
              <span>
                <strong>Notausgang.</strong> Wenn du im Dienst bist und nicht einstempeln
                konntest, kannst du die Liste trotzdem öffnen. Das wird im Zugriffsprotokoll
                eigens vermerkt.
              </span>
            </p>
            <button
              data-kita="notausgang"
              onClick={() => { setNotausgang(true); void laden(true) }}
              className="w-full h-11 rounded-xl border border-amber-300 bg-white text-amber-900 font-semibold text-sm flex items-center justify-center gap-2"
            >
              <DoorOpen size={16} /> Trotzdem öffnen
            </button>
          </div>
        )}

        <button onClick={() => void laden()} className="text-xs text-gray-400 flex items-center gap-1.5 mx-auto">
          <RefreshCw size={12} className={laedt ? 'animate-spin' : ''} /> Erneut prüfen
        </button>
      </div>
    )
  }

  if (!liste) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-gray-500">
        {laedt
          ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Liste wird geladen …</span>
          : fehler || 'Keine Liste.'}
      </div>
    )
  }

  const kind = liste.kinder.find(k => k.id === gewaehlt) ?? null
  const ohneTag = liste.kinder.filter(k => k.stand === 'erwartet' && !k.vereinbart)

  return (
    <div className="space-y-3" data-kita="liste">
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-navy text-lg truncate" data-kita="gruppenname">{liste.gruppe.name}</p>
            <p className="text-xs text-gray-500">
              {datumKurz(liste.tag)} · Stand {liste.jetzt}
            </p>
          </div>
          <button
            onClick={() => void laden()} aria-label="Liste neu laden"
            className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500"
          >
            <RefreshCw size={16} className={laedt ? 'animate-spin' : ''} />
          </button>
        </div>

        {liste.weg === 'notausgang' && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2">
            <ShieldAlert size={14} className="shrink-0 mt-0.5" />
            Geöffnet über den Notausgang, ohne eingestempelt zu sein. Das ist im
            Zugriffsprotokoll vermerkt.
          </p>
        )}

        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ['da', liste.zahlen.da, 'da', 'text-teal-700 bg-teal-50'],
            ['erwartet', liste.zahlen.erwartet, 'fehlen noch', 'text-navy bg-gray-50'],
            ['abgemeldet', liste.zahlen.abgemeldet, 'abgemeldet', 'text-gray-600 bg-gray-50'],
            ['gegangen', liste.zahlen.gegangen, 'gegangen', 'text-gray-600 bg-gray-50'],
          ].map(([kennung, zahl, text, farbe]) => (
            <div key={kennung} className={`rounded-xl py-2 ${farbe}`}>
              <p className="text-xl font-bold tabular-nums" data-kita={`zahl-${kennung}`}>{zahl}</p>
              <p className="text-[11px]">{text}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary" className="flex-1 h-11" disabled={arbeitet}
            data-kita="bestaetigen"
            onClick={() => senden('/api/kita/gruppe/bestaetigen', 'POST', {
              anwesend: liste.zahlen.da, ...(unitId ? { unitId } : {}),
            })}
          >
            <Check size={16} /> {liste.zahlen.da} {liste.zahlen.da === 1 ? 'Kind' : 'Kinder'} durchgezählt
          </Button>
        </div>
        <p className="text-[11px] text-gray-400 -mt-1" data-kita="zuletzt-bestaetigt">
          {liste.bestaetigt
            ? `Zuletzt bestätigt um ${liste.bestaetigt.uhrzeit} mit ${liste.bestaetigt.anwesend} ${liste.bestaetigt.anwesend === 1 ? 'Kind' : 'Kindern'}.`
            : 'Heute noch nicht durchgezählt. Köpfe zählen, mit der Zahl vergleichen, bestätigen.'}
        </p>

        {meldung && !gewaehlt && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="meldung">
            {meldung}
          </p>
        )}
      </div>

      {liste.kinder.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-gray-500">
          <Users size={22} className="mx-auto text-gray-300 mb-2" />
          Dieser Gruppe ist heute kein Kind zugeordnet.
        </div>
      )}

      {ABSCHNITTE.map(a => {
        const kinder = liste.kinder.filter(k =>
          k.stand === a.stand && (a.stand !== 'erwartet' || k.vereinbart))
        if (kinder.length === 0) return null
        return (
          <Abschnitt key={a.stand} titel={`${a.titel} · ${kinder.length}`}>
            {kinder.map(k => (
              <Zeile
                key={k.id} kind={k} arbeitet={arbeitet}
                onOeffnen={() => { setMeldung(''); setGewaehlt(k.id) }}
                onKommen={() => senden('/api/kita/aufenthalt', 'POST', { kindId: k.id, aktion: 'kommen' })}
              />
            ))}
          </Abschnitt>
        )
      })}

      {ohneTag.length > 0 && (
        <Abschnitt titel={`Heute kein Betreuungstag · ${ohneTag.length}`}>
          {ohneTag.map(k => (
            <Zeile
              key={k.id} kind={k} arbeitet={arbeitet}
              onOeffnen={() => { setMeldung(''); setGewaehlt(k.id) }}
              onKommen={() => senden('/api/kita/aufenthalt', 'POST', { kindId: k.id, aktion: 'kommen' })}
            />
          ))}
        </Abschnitt>
      )}

      <Kindblatt
        kind={kind} tag={liste.tag} leitung={liste.weg === 'leitung'}
        notausgang={notausgang} arbeitet={arbeitet} meldung={meldung}
        onSchliessen={() => { setGewaehlt(null); setMeldung('') }}
        senden={senden}
        neuLaden={async () => { await laden(); onAenderung?.() }}
      />
    </div>
  )
}

function Abschnitt({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1 mb-1.5">{titel}</p>
      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden">
        {children}
      </div>
    </div>
  )
}

function unterzeile(k: Listenkind): string {
  const offen = k.aufenthalte.find(a => !a.gehen)
  if (k.stand === 'da' && offen) {
    return `seit ${offen.kommen}${k.betreuung ? ` · vereinbart bis ${k.betreuung.bis}` : ''}`
  }
  if (k.stand === 'gegangen') {
    const letzter = k.aufenthalte[k.aufenthalte.length - 1]
    return `${letzter.kommen}–${letzter.gehen}${letzter.abgeholtVon ? ` · abgeholt von ${letzter.abgeholtVon}` : ''}`
  }
  if (k.stand === 'abgemeldet' && k.abgemeldet) {
    return `bis ${datumKurz(k.abgemeldet.bis)}${k.abgemeldet.grund ? ` · ${k.abgemeldet.grund}` : ''}`
  }
  if (!k.vereinbart) return 'heute nicht vereinbart'
  return k.betreuung ? `vereinbart ${k.betreuung.von}–${k.betreuung.bis}` : 'noch nicht gekommen'
}

function Zeile({ kind, arbeitet, onOeffnen, onKommen }: {
  kind: Listenkind; arbeitet: boolean; onOeffnen: () => void; onKommen: () => void
}) {
  return (
    <div className="flex items-center gap-2 pl-4 pr-2 py-2.5" data-kind={kind.id} data-stand={kind.stand}>
      <button onClick={onOeffnen} className="min-w-0 flex-1 text-left py-1">
        <p className="font-semibold text-navy truncate">{kind.vorname} {kind.nachname}</p>
        <p className="text-xs text-gray-500 truncate">{unterzeile(kind)}</p>
        {kind.hinweis && (
          <p className="text-xs text-amber-800 mt-0.5 flex items-start gap-1">
            <AlertTriangle size={12} className="shrink-0 mt-0.5" />
            <span className="line-clamp-2">{kind.hinweis}</span>
          </p>
        )}
      </button>
      {kind.stand === 'da' ? (
        <button
          onClick={onOeffnen} disabled={arbeitet} data-kita="geht"
          className="h-11 px-3.5 rounded-xl bg-navy text-white text-sm font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <LogOut size={15} /> Geht
        </button>
      ) : (
        <button
          onClick={onKommen} disabled={arbeitet} data-kita="kommt"
          className="h-11 px-3.5 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <LogIn size={15} /> Kommt
        </button>
      )}
    </div>
  )
}

/**
 * Das Blatt eines Kindes: alles, was man an der Tür für EIN Kind braucht.
 *
 * Die Telefonnummern stehen nicht in der Liste und werden erst hier geholt,
 * auf ausdrücklichen Knopfdruck — der Abruf wird mit dem Kind festgehalten.
 */
function Kindblatt({ kind, tag, leitung, notausgang, arbeitet, meldung, onSchliessen, senden, neuLaden }: {
  kind: Listenkind | null
  tag: string
  leitung: boolean
  notausgang: boolean
  arbeitet: boolean
  meldung: string
  onSchliessen: () => void
  senden: (pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>) =>
    Promise<{ ok: boolean; body: Record<string, unknown> }>
  /** Die Liste neu holen, ohne etwas zu buchen — nach einer Berichtigung. */
  neuLaden: () => Promise<void>
}) {
  const [kontakte, setKontakte] = useState<Kontakt[] | null>(null)
  const [kontaktFehler, setKontaktFehler] = useState('')
  const [abmelden, setAbmelden] = useState(false)
  const [von, setVon] = useState(tag)
  const [bis, setBis] = useState(tag)
  const [grund, setGrund] = useState('')
  const [berichtigen, setBerichtigen] = useState<string | null>(null)
  const [neuKommen, setNeuKommen] = useState('')
  const [neuGehen, setNeuGehen] = useState('')
  const [warum, setWarum] = useState('')
  const [berichtigungFehler, setBerichtigungFehler] = useState('')
  const kindId = kind?.id

  useEffect(() => {
    setKontakte(null); setKontaktFehler(''); setAbmelden(false)
    setVon(tag); setBis(tag); setGrund(''); setBerichtigen(null); setBerichtigungFehler('')
  }, [kindId, tag])

  if (!kind) return <Modal open={false} onClose={onSchliessen}>{null}</Modal>

  const offen = kind.aufenthalte.find(a => !a.gehen)
  const buche = async (daten: Record<string, unknown>) => {
    const r = await senden('/api/kita/aufenthalt', 'POST', { kindId: kind.id, ...daten })
    if (r.ok) onSchliessen()
  }

  const kontakteHolen = async () => {
    setKontaktFehler('')
    const r = await fetch(`/api/kita/kinder/${kind.id}/kontakte${notausgang ? '?notausgang=1' : ''}`)
    const d = await r.json().catch(() => ({}))
    if (r.ok) setKontakte(d.kontakte ?? [])
    else setKontaktFehler(d.error ?? 'Die Kontakte konnten nicht geladen werden.')
  }

  const berichtigungSenden = async (aufenthaltId: string, entfernen: boolean) => {
    setBerichtigungFehler('')
    const r = await fetch(`/api/kita/aufenthalt/${aufenthaltId}`, {
      method: entfernen ? 'DELETE' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entfernen
        ? { grund: warum }
        : { kommen: neuKommen, gehen: neuGehen || null, grund: warum }),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setBerichtigungFehler(d.error ?? 'Das hat nicht geklappt.'); return }
    setBerichtigen(null)
    onSchliessen()
    await neuLaden()
  }

  return (
    <Modal open onClose={onSchliessen} title={`${kind.vorname} ${kind.nachname}`}>
      <div className="space-y-4" data-kita="kindblatt">
        {kind.hinweis && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" /> {kind.hinweis}
          </p>
        )}

        {meldung && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="meldung">
            {meldung}
          </p>
        )}

        {/* ── Kommen / Gehen ── */}
        {kind.stand === 'da' ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Wer holt {kind.vorname} ab?
            </p>
            {kind.abholer.length === 0 && (
              <p className="text-sm text-gray-500">
                Für heute ist niemand als abholberechtigt bestätigt.
              </p>
            )}
            {kind.abholer.map(a => (
              <button
                key={a.id} disabled={arbeitet} data-kita="abholer"
                onClick={() => buche({ aktion: 'gehen', abgeholtVonKontaktId: a.id })}
                className="w-full text-left rounded-xl border border-gray-200 px-3.5 py-3 flex items-center gap-3 disabled:opacity-50"
              >
                <LogOut size={16} className="text-navy shrink-0" />
                <span className="min-w-0">
                  <span className="block font-semibold text-navy truncate">{a.name}</span>
                  <span className="block text-xs text-gray-500">
                    {[a.verhaeltnis, a.sorgeberechtigt ? 'sorgeberechtigt' : 'mit Vollmacht'].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
            ))}
            <button
              disabled={arbeitet} data-kita="geht-allein"
              onClick={() => buche({ aktion: 'gehen' })}
              className="w-full rounded-xl border border-dashed border-gray-300 px-3.5 py-3 text-sm text-gray-600 disabled:opacity-50"
            >
              Geht allein oder ohne Angabe
            </button>
            <p className="text-[11px] text-gray-400">
              Wer hier nicht steht, ist für heute nicht bestätigt. Im Zweifel die Leitung fragen.
            </p>
          </div>
        ) : (
          <Button className="w-full h-12" disabled={arbeitet} onClick={() => buche({ aktion: 'kommen' })}>
            <LogIn size={16} /> {kind.vorname} ist gekommen
          </Button>
        )}

        {/* ── Heute ── */}
        {kind.aufenthalte.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Heute</p>
            {kind.aufenthalte.map(a => (
              <div key={a.id} className="text-sm text-navy">
                <div className="flex items-center gap-2">
                  <span className="tabular-nums">{a.kommen} – {a.gehen ?? 'noch da'}</span>
                  {a.abgeholtVon && <span className="text-gray-500">· {a.abgeholtVon}</span>}
                  {leitung && berichtigen !== a.id && (
                    <button
                      className="ml-auto text-xs text-brand-dark font-semibold underline"
                      onClick={() => {
                        setBerichtigen(a.id); setNeuKommen(a.kommen); setNeuGehen(a.gehen ?? '')
                        setWarum(''); setBerichtigungFehler('')
                      }}
                    >
                      Berichtigen
                    </button>
                  )}
                </div>
                {leitung && berichtigen === a.id && (
                  <div className="mt-2 space-y-2 bg-white rounded-xl border border-gray-200 p-3">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-gray-500">Gekommen
                        <input type="time" value={neuKommen} onChange={e => setNeuKommen(e.target.value)}
                          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                      </label>
                      <label className="text-xs text-gray-500">Gegangen
                        <input type="time" value={neuGehen} onChange={e => setNeuGehen(e.target.value)}
                          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                      </label>
                    </div>
                    <label className="block text-xs text-gray-500">Warum wird berichtigt?
                      <input value={warum} onChange={e => setWarum(e.target.value)}
                        placeholder="z. B. falsches Kind angetippt"
                        className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                    </label>
                    {berichtigungFehler && <p className="text-xs text-red-700">{berichtigungFehler}</p>}
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => berichtigungSenden(a.id, false)}>Speichern</Button>
                      <Button size="sm" variant="ghost" className="border border-gray-200"
                        onClick={() => berichtigungSenden(a.id, true)}>Entfernen</Button>
                      <Button size="sm" variant="ghost" onClick={() => setBerichtigen(null)}>Abbrechen</Button>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Die Begründung, der alte und der neue Stand stehen danach im Protokoll.
                    </p>
                  </div>
                )}
              </div>
            ))}
            <button
              disabled={arbeitet} data-kita="zuruecknehmen"
              onClick={() => senden('/api/kita/aufenthalt', 'POST', { kindId: kind.id, aktion: 'zuruecknehmen' })}
              className="text-xs text-gray-500 flex items-center gap-1.5 pt-1 disabled:opacity-50"
            >
              <Undo2 size={12} /> Letzte Buchung zurücknehmen (zehn Minuten lang möglich)
            </button>
          </div>
        )}

        {/* ── Abmelden ── */}
        {kind.abgemeldet ? (
          <div className="bg-gray-50 rounded-xl p-3 space-y-2">
            <p className="text-sm text-navy flex items-start gap-2">
              <CalendarOff size={15} className="text-gray-400 shrink-0 mt-0.5" />
              <span>
                Abgemeldet {datumKurz(kind.abgemeldet.von)}
                {kind.abgemeldet.bis !== kind.abgemeldet.von && ` bis ${datumKurz(kind.abgemeldet.bis)}`}
                {kind.abgemeldet.grund && <span className="text-gray-500"> · {kind.abgemeldet.grund}</span>}
              </span>
            </p>
            <button
              disabled={arbeitet}
              onClick={() => senden(`/api/kita/abwesenheit/${kind.abgemeldet!.id}${notausgang ? '?notausgang=1' : ''}`, 'DELETE')}
              className="text-xs text-brand-dark font-semibold underline disabled:opacity-50"
            >
              Abmeldung zurücknehmen
            </button>
          </div>
        ) : abmelden ? (
          <div className="rounded-xl border border-gray-200 p-3 space-y-2.5">
            <p className="text-sm font-semibold text-navy">{kind.vorname} abmelden</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-gray-500">Von
                <input type="date" value={von} min={leitung ? undefined : tag}
                  onChange={e => { setVon(e.target.value); if (e.target.value > bis) setBis(e.target.value) }}
                  className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
              </label>
              <label className="text-xs text-gray-500">Bis einschließlich
                <input type="date" value={bis} min={von} onChange={e => setBis(e.target.value)}
                  className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
              </label>
            </div>
            <div className="flex gap-2">
              {[['Heute', 0], ['Bis morgen', 1], ['Diese Woche', 4]].map(([text, n]) => (
                <button key={text} onClick={() => { setVon(tag); setBis(tagPlus(tag, n as number)) }}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-600">
                  {text}
                </button>
              ))}
            </div>
            <label className="block text-xs text-gray-500">Grund (freiwillig)
              <input value={grund} onChange={e => setGrund(e.target.value)} maxLength={200}
                placeholder="muss nicht ausgefüllt werden"
                className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
            </label>
            <p className="text-[11px] text-gray-400">
              Die Gruppe muss wissen, dass ein Kind fehlt — nicht, warum. Ein Grund wie
              &bdquo;krank&ldquo; ist ein Gesundheitsdatum; trag ihn nur ein, wenn die Eltern
              ihn ausdrücklich mitteilen wollten.
            </p>
            <div className="flex gap-2">
              <Button className="flex-1" disabled={arbeitet} data-kita="abmelden-senden"
                onClick={async () => {
                  const r = await senden('/api/kita/abwesenheit', 'POST', {
                    kindId: kind.id, von, bis, grund: grund.trim() || null,
                  })
                  if (r.ok) onSchliessen()
                }}>
                Abmelden
              </Button>
              <Button variant="ghost" className="border border-gray-200" onClick={() => setAbmelden(false)}>
                Abbrechen
              </Button>
            </div>
          </div>
        ) : (
          <button
            data-kita="abmelden"
            onClick={() => setAbmelden(true)}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-navy font-semibold flex items-center gap-2"
          >
            <CalendarOff size={16} className="text-gray-400" /> Abmelden …
          </button>
        )}

        {/* ── Kontakte ── */}
        {kontakte === null ? (
          <div>
            <button
              data-kita="kontakte"
              onClick={kontakteHolen}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-navy font-semibold flex items-center gap-2"
            >
              <Phone size={16} className="text-gray-400" /> Kontakte und Telefonnummern zeigen
            </button>
            <p className="text-[11px] text-gray-400 mt-1.5">
              Der Abruf wird mit diesem Kind im Zugriffsprotokoll festgehalten.
            </p>
            {kontaktFehler && <p className="text-xs text-red-700 mt-1">{kontaktFehler}</p>}
          </div>
        ) : (
          <div className="space-y-1.5" data-kita="kontaktliste">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Kontakte</p>
            {kontakte.length === 0 && <p className="text-sm text-gray-500">Keine bestätigten Kontakte.</p>}
            {kontakte.map(c => (
              <div key={c.id} className="rounded-xl border border-gray-200 px-3.5 py-2.5 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy truncate">{c.name}</p>
                  <p className="text-xs text-gray-500">
                    {[
                      c.verhaeltnis,
                      c.sorgeberechtigt ? 'sorgeberechtigt' : null,
                      c.notfallkontakt ? 'Notfallkontakt' : null,
                      c.darfHeuteAbholen ? 'darf heute abholen' : 'darf heute NICHT abholen',
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {c.telefon && (
                  <a href={`tel:${c.telefon.replace(/[^0-9+]/g, '')}`}
                    className="h-10 px-3 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center gap-1.5 shrink-0">
                    <Phone size={14} /> {c.telefon}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
