'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Plus, Search, Loader2, AlertTriangle, Trash2, Check, X, Phone, FileText, Printer,
  Smartphone, Mail, FileSignature,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { wocheKurz } from '@/lib/kita/betreuungszeit'
import { Kinderverlauf } from './Kinderverlauf'
import { Kinderangaben, type Angabe } from './Kinderangaben'
import { Kinderheimweg, type Heimwegzeile } from './Kinderheimweg'
import { Kinderchip, type ChipInAkte } from './Kinderchip'
import { Aktenverbandbuch } from './Aktenverbandbuch'
import { Kindererklaerungen } from './Kindererklaerungen'
import { Kindereinwilligungen, type EinwilligungInAkte } from './Kindereinwilligungen'
import type { ErklaerungFuerLeitung } from '@/lib/kita/erklaerung'
import { KitaAbgleich } from './KitaAbgleich'

/**
 * §302 Die Kinder einer Einrichtung und die Kinderakte, soweit Stufe 1 sie
 * kennt: Stammdaten, Gruppe, Betreuungszeiten, Kontakte.
 *
 * WAS DIE LISTE NICHT ZEIGT
 * Hinweise und Telefonnummern. Die Liste ist zum Finden da; was über ein
 * einzelnes Kind gespeichert ist, steht in dessen Akte — und deren Öffnen
 * wird je Kind festgehalten.
 */

interface Kind {
  id: string; vorname: string; nachname: string; geburtsdatum: string | null
  betreuungVon: string; betreuungBis: string | null; locationId: string
  unitId: string | null; hatHinweis: boolean; kontakte: number; betreuungstage: number
}
interface Gruppe { id: string; name: string; locationId: string }
interface Standort { id: string; name: string }

interface Akte {
  heute: string
  kind: {
    id: string; vorname: string; nachname: string; geburtsdatum: string | null
    betreuungVon: string; betreuungBis: string | null; locationId: string
    hinweis: string | null; unitId: string | null; hatAufenthalte: boolean
  }
  gruppen: { id: string; name: string }[]
  verlauf: { id: string; unitId: string; name: string; von: string; bis: string | null }[]
  zeiten: { wochentag: number; von: string; bis: string }[]
  /** §327 Seit wann die Zeiten oben gelten — `null`: seit Beginn der Betreuung. */
  zeitenSeit: string | null
  /** §327 Was davor vereinbart war, die jüngste Fassung zuerst. */
  zeitenFrueher: { id: string; gueltigBis: string; zeiten: { wochentag: number; von: string; bis: string }[] }[]
  /** §328 Die freien Felder des Trägers, mit dem, was für dieses Kind eingetragen ist. */
  angaben: Angabe[]
  /** §351 Der feste Heimweg, je Wochentag höchstens eine Zeile. */
  heimweg: Heimwegzeile[]
  /** §357 Der Fingerabdruck dieser Zeilen — wer den Heimweg speichert, schickt ihn mit. */
  heimwegFassung: string
  /** §360 Die Erklärungen der Eltern zum Heimweg, die neueste zuerst. */
  erklaerungen: ErklaerungFuerLeitung[]
  /** §371 Die Einwilligungen des Kindes, je Thema — nur zum Lesen. */
  einwilligungen: EinwilligungInAkte[]
  /** §390 Ob das Kind einen Chip hat — nie dessen Nummer. */
  chip: ChipInAkte | null
  kontakte: Kontakt[]
}
interface Kontakt {
  id: string; name: string | null; verhaeltnis: string | null; telefon: string | null
  sorgeberechtigt: boolean; abholberechtigt: boolean; notfallkontakt: boolean
  abholenVon: string | null; abholenBis: string | null
  status: 'gemeldet' | 'bestaetigt' | 'widerrufen'; darfHeuteAbholen: boolean
  /** §305 Der Eltern-Zugang dieses Kontakts. */
  zugang: {
    stand: 'verknuepft' | 'eingeladen' | 'abgelaufen' | 'keiner'
    /** Nur bestätigte Sorgeberechtigte können eingeladen werden. */
    moeglich: boolean
    email: string | null
    eingeladenAm: string | null
    gueltigBis: string | null
  }
}

const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const datumKurz = (iso: string | null) => {
  if (!iso) return ''
  const [j, m, t] = iso.split('-')
  return t && m ? `${t}.${m}.${j}` : iso
}
const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

async function anfrage(pfad: string, methode: string, daten?: unknown) {
  const r = await fetch(pfad, {
    method: methode,
    headers: { 'Content-Type': 'application/json' },
    body: daten === undefined ? undefined : JSON.stringify(daten),
  })
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, any> }
}

export function Kinderverwaltung({ oeffneKind, onGeoeffnet }: {
  /** Ein Kind, dessen Akte gleich aufgehen soll (von der Übersicht aus). */
  oeffneKind?: string | null
  onGeoeffnet?: () => void
}) {
  const { showToast } = useToast()
  const [kinder, setKinder] = useState<Kind[]>([])
  const [gruppen, setGruppen] = useState<Gruppe[]>([])
  const [standorte, setStandorte] = useState<Standort[]>([])
  const [heute, setHeute] = useState('')
  const [laedt, setLaedt] = useState(true)
  const [fehler, setFehler] = useState('')
  const [status, setStatus] = useState<'aktiv' | 'beendet'>('aktiv')
  const [suche, setSuche] = useState('')
  const [gruppe, setGruppe] = useState('')
  const [neu, setNeu] = useState(false)
  const [akte, setAkte] = useState<string | null>(null)
  /** §327 Aus dem Abgleich geöffnet: Die Akte schlägt die Anwesenheit in diesem Monat gleich auf. */
  const [akteMonat, setAkteMonat] = useState<string | null>(null)

  /*
   * §328 Die jeweils LETZTE Anfrage zählt (§318).
   *
   * Vorher setzte jede Antwort die Liste, wann immer sie eintraf. Wer den Filter auf „Betreuung beendet"
   * stellte, während die erste Liste noch lud, schickte eine zweite Anfrage hinterher — und kam die Antwort der
   * ERSTEN zuletzt, standen unter „Betreuung beendet" die betreuten Kinder. Aufgefallen in der Browser-Prüfung
   * zu den Aktenfeldern, die an dieser Stelle nicht wartet; den Fehler gibt es seit Stufe 1.
   */
  const laufend = useRef(0)
  const laden = useCallback(async () => {
    const nummer = ++laufend.current
    setLaedt(true)
    const r = await anfrage(`/api/kita/kinder?status=${status}`, 'GET').catch(() => null)
    if (nummer !== laufend.current) return   // eine neuere Auswahl ist schon unterwegs
    if (r?.ok) {
      setKinder(r.body.kinder ?? []); setGruppen(r.body.gruppen ?? [])
      setStandorte(r.body.standorte ?? []); setHeute(r.body.heute ?? ''); setFehler('')
    } else {
      setFehler(fehlertext(r?.body, 'Die Kinder konnten nicht geladen werden.'))
    }
    setLaedt(false)
  }, [status])
  useEffect(() => { void laden() }, [laden])

  useEffect(() => {
    if (oeffneKind) { setAkteMonat(null); setAkte(oeffneKind); onGeoeffnet?.() }
  }, [oeffneKind, onGeoeffnet])

  const gefiltert = useMemo(() => {
    const s = suche.trim().toLowerCase()
    return kinder.filter(k =>
      (!s || `${k.vorname} ${k.nachname}`.toLowerCase().includes(s))
      && (!gruppe || (gruppe === 'ohne' ? !k.unitId : k.unitId === gruppe)))
  }, [kinder, suche, gruppe])

  const gruppenName = (id: string | null) =>
    id ? gruppen.find(g => g.id === id)?.name ?? 'Gruppe entfernt' : null

  return (
    <div className="space-y-4" data-kita="kinder">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={suche} onChange={e => setSuche(e.target.value)} placeholder="Kind suchen"
            className="w-full h-11 pl-9 pr-3 rounded-xl border border-gray-200 text-sm text-navy bg-white"
          />
        </div>
        <select value={gruppe} onChange={e => setGruppe(e.target.value)}
          className="h-11 px-3 rounded-xl border border-gray-200 text-sm text-navy bg-white">
          <option value="">Alle Gruppen</option>
          {gruppen.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          <option value="ohne">Ohne Gruppe</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value as 'aktiv' | 'beendet')}
          className="h-11 px-3 rounded-xl border border-gray-200 text-sm text-navy bg-white">
          <option value="aktiv">In Betreuung</option>
          <option value="beendet">Betreuung beendet</option>
        </select>
        <Button onClick={() => setNeu(true)} data-kita="kind-neu">
          <Plus size={16} /> Kind aufnehmen
        </Button>
      </div>

      {/* §327 Je Haus und Monat: wer länger da war als vereinbart. Ein Tipp auf ein Kind öffnet die Akte in dem Monat. */}
      <KitaAbgleich onKind={(id, monat) => { setAkteMonat(monat); setAkte(id) }} />

      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" data-kita="kinderliste">
        {laedt && (
          <p className="p-5 text-sm text-gray-500 flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" /> Wird geladen …
          </p>
        )}
        {!laedt && fehler && <p className="p-5 text-sm text-red-700">{fehler}</p>}
        {!laedt && !fehler && gefiltert.length === 0 && (
          <p className="p-6 text-sm text-gray-500 text-center">
            {kinder.length === 0
              ? status === 'aktiv'
                ? 'Noch kein Kind aufgenommen.'
                : 'Keine beendeten Betreuungen.'
              : 'Kein Kind passt zu dieser Suche.'}
          </p>
        )}
        {!laedt && gefiltert.map(k => (
          <button key={k.id} onClick={() => { setAkteMonat(null); setAkte(k.id) }} data-kind={k.id}
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-navy truncate">{k.nachname}, {k.vorname}</p>
              <p className="text-xs text-gray-500 truncate">
                {gruppenName(k.unitId) ?? <span className="text-amber-700 font-semibold">ohne Gruppe</span>}
                {k.betreuungBis && ` · Betreuung bis ${datumKurz(k.betreuungBis)}`}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
              {k.hatHinweis && (
                <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 flex items-center gap-1">
                  <AlertTriangle size={11} /> Hinweis
                </span>
              )}
              <span className={`px-2 py-1 rounded-lg ${k.kontakte === 0 ? 'bg-red-50 text-red-700 font-semibold' : 'bg-gray-100 text-gray-600'}`}>
                {k.kontakte === 0 ? 'kein Kontakt' : `${k.kontakte} ${k.kontakte === 1 ? 'Kontakt' : 'Kontakte'}`}
              </span>
            </div>
          </button>
        ))}
      </div>

      <KindAufnehmen
        open={neu} heute={heute} gruppen={gruppen} standorte={standorte}
        onClose={() => setNeu(false)}
        onAngelegt={id => { setNeu(false); showToast('Kind aufgenommen', 'success'); void laden(); setAkteMonat(null); setAkte(id) }}
      />
      <Kinderakte
        kindId={akte} verlaufMonat={akteMonat}
        onClose={() => { setAkte(null); setAkteMonat(null); void laden() }}
      />
    </div>
  )
}

// ── Aufnehmen ───────────────────────────────────────────────────────────────

function KindAufnehmen({ open, heute, gruppen, standorte, onClose, onAngelegt }: {
  open: boolean; heute: string; gruppen: Gruppe[]; standorte: Standort[]
  onClose: () => void; onAngelegt: (id: string) => void
}) {
  const leer = { vorname: '', nachname: '', geburtsdatum: '', betreuungVon: '', locationId: '', unitId: '', hinweis: '' }
  const [f, setF] = useState(leer)
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)

  useEffect(() => {
    if (open) {
      setF({ ...leer, betreuungVon: heute, locationId: standorte[0]?.id ?? '' })
      setFehler('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const gruppenHier = gruppen.filter(g => g.locationId === f.locationId)

  const speichern = async () => {
    setSendet(true); setFehler('')
    const r = await anfrage('/api/kita/kinder', 'POST', {
      locationId: f.locationId, vorname: f.vorname, nachname: f.nachname,
      geburtsdatum: f.geburtsdatum || null, betreuungVon: f.betreuungVon,
      unitId: f.unitId || undefined, hinweis: f.hinweis || null,
    })
    setSendet(false)
    if (r.ok) onAngelegt(r.body.kind.id)
    else setFehler(fehlertext(r.body, 'Das Kind konnte nicht angelegt werden.'))
  }

  return (
    <Modal open={open} onClose={onClose} title="Kind aufnehmen">
      <div className="space-y-4">
        {fehler && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{fehler}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Input label="Vorname" name="kita-vorname" value={f.vorname} onChange={e => setF(x => ({ ...x, vorname: e.target.value }))} />
          <Input label="Nachname" name="kita-nachname" value={f.nachname} onChange={e => setF(x => ({ ...x, nachname: e.target.value }))} />
        </div>
        {standorte.length > 1 && (
          <Select label="Standort" value={f.locationId}
            onChange={e => setF(x => ({ ...x, locationId: e.target.value, unitId: '' }))}>
            {standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Select label="Gruppe" name="kita-gruppe" value={f.unitId} onChange={e => setF(x => ({ ...x, unitId: e.target.value }))}>
            <option value="">noch keine</option>
            {gruppenHier.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
          <Input label="Betreuung ab" type="date" value={f.betreuungVon}
            onChange={e => setF(x => ({ ...x, betreuungVon: e.target.value }))} />
        </div>
        <Input label="Geburtsdatum (freiwillig)" type="date" value={f.geburtsdatum}
          onChange={e => setF(x => ({ ...x, geburtsdatum: e.target.value }))}
          hint="Die Tagesliste braucht es nicht. Nur eintragen, wenn die Einrichtung es wirklich verwendet." />
        <div>
          <label className="block text-sm font-semibold text-navy mb-1.5">Hinweis für die Gruppe (freiwillig)</label>
          <textarea
            value={f.hinweis} onChange={e => setF(x => ({ ...x, hinweis: e.target.value }))}
            rows={2} maxLength={500} placeholder="z. B. Nussallergie — Notfallset im Gruppenraum"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-navy placeholder-gray-400 focus:outline-none focus:border-brand resize-none"
          />
          <p className="text-xs text-gray-400 mt-1">
            Steht in der Tagesliste der Gruppe. Wird verschlüsselt gespeichert und mit dem
            Ende der Betreuung gelöscht.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1 border border-gray-200" onClick={onClose}>Abbrechen</Button>
          <Button className="flex-1" loading={sendet} onClick={speichern} data-kita="kind-speichern">Aufnehmen</Button>
        </div>
      </div>
    </Modal>
  )
}

// ── Die Kinderakte ──────────────────────────────────────────────────────────

function Kinderakte({ kindId, verlaufMonat, onClose }: {
  kindId: string | null
  /** §327 Aus dem Abgleich geöffnet: der Monat, in dem die Anwesenheit aufgeschlagen sein soll. */
  verlaufMonat?: string | null
  onClose: () => void
}) {
  const { showToast } = useToast()
  const [a, setA] = useState<Akte | null>(null)
  const [fehler, setFehler] = useState('')
  const [form, setForm] = useState({ vorname: '', nachname: '', geburtsdatum: '', betreuungVon: '', betreuungBis: '', hinweis: '' })
  const [zeiten, setZeiten] = useState<Record<number, { an: boolean; von: string; bis: string }>>({})
  const [wechsel, setWechsel] = useState({ unitId: '', ab: '' })
  /** §327 Ab wann geänderte Betreuungszeiten gelten — vorbelegt mit heute. */
  const [zeitenAb, setZeitenAb] = useState('')
  const [meldung, setMeldung] = useState('')
  const [auskunft, setAuskunft] = useState<Record<string, any> | null>(null)
  /** §371 Wann die Akte zuletzt geladen wurde: Die Einwilligungen sagen dazu, von wann ihr Stand ist. */
  const [geladenUm, setGeladenUm] = useState<string | null>(null)
  /** §360 Zählt die übernommenen Erklärungen: Danach liest der Abschnitt „Fester Heimweg" neu ein. */
  const [heimwegEinlesen, setHeimwegEinlesen] = useState(0)

  /*
   * Jeder Abschnitt der Akte hat eigene Eingabefelder. Sie werden beim
   * ersten Laden gefüllt und danach nur der Abschnitt, der gerade
   * gespeichert wurde.
   *
   * Vorher füllte jedes Nachladen ALLE Felder neu — auch nach dem Eintragen
   * eines Kontakts. Wer oben einen Hinweis getippt und unten erst noch die
   * Großmutter eingetragen hatte, fand den Hinweis danach leer: Die Akte
   * hatte ihn stillschweigend verworfen.
   */
  type Abschnitt = 'stamm' | 'zeiten' | 'gruppe' | 'heimweg'
  const gefuelltFuer = useRef<string | null>(null)
  const laden = useCallback(async (neu: Abschnitt[] = []) => {
    if (!kindId) return
    const r = await anfrage(`/api/kita/kinder/${kindId}`, 'GET').catch(() => null)
    if (!r?.ok) { setFehler(fehlertext(r?.body, 'Die Akte konnte nicht geladen werden.')); return }
    const d = r.body as Akte
    // §371 Im selben Zug wie die Daten: Die Uhrzeit gehört zu DIESEM Stand, nicht zu einem früheren.
    setA(d); setFehler(''); setGeladenUm(new Date().toISOString())
    const erstesMal = gefuelltFuer.current !== kindId
    gefuelltFuer.current = kindId
    if (erstesMal || neu.includes('stamm')) {
      setForm({
        vorname: d.kind.vorname, nachname: d.kind.nachname,
        geburtsdatum: d.kind.geburtsdatum ?? '', betreuungVon: d.kind.betreuungVon,
        betreuungBis: d.kind.betreuungBis ?? '', hinweis: d.kind.hinweis ?? '',
      })
    }
    if (erstesMal || neu.includes('zeiten')) {
      const z: Record<number, { an: boolean; von: string; bis: string }> = {}
      for (let w = 1; w <= 7; w++) {
        const e = d.zeiten.find(x => x.wochentag === w)
        z[w] = e ? { an: true, von: e.von, bis: e.bis } : { an: false, von: '08:00', bis: '16:00' }
      }
      setZeiten(z)
      setZeitenAb(d.heute)
    }
    if (erstesMal || neu.includes('gruppe')) {
      setWechsel({ unitId: d.kind.unitId ?? '', ab: d.heute })
    }
    // §360 Im selben Zug wie `setA` oben: Der Abschnitt bekommt den neuen Heimweg
    // und den Anstoß zusammen. Ob er wirklich neu füllt, entscheidet er selbst —
    // nicht, wenn dort gerade etwas getippt ist (`Kinderheimweg`, §6).
    if (neu.includes('heimweg')) setHeimwegEinlesen(n => n + 1)
  }, [kindId])

  useEffect(() => {
    setA(null); setFehler(''); setMeldung(''); setAuskunft(null)
    gefuelltFuer.current = null
    void laden()
  }, [laden])

  const aendern = async (daten: unknown, erfolg: string, abschnitt: Abschnitt) => {
    setMeldung('')
    const r = await anfrage(`/api/kita/kinder/${kindId}`, 'PATCH', daten)
    if (r.ok) { showToast(erfolg, 'success'); await laden([abschnitt]) }
    else setMeldung(fehlertext(r.body, 'Das hat nicht geklappt.'))
  }

  if (!kindId) return null

  /** §308 Eintragungen der Eltern, die auf die Bestätigung der Einrichtung warten. */
  const wartend = a?.kontakte.filter(c => c.status === 'gemeldet').length ?? 0
  /** §360 Eine Erklärung der Eltern zum Heimweg, über die noch nicht entschieden ist. */
  const erklaerungWartet = a?.erklaerungen?.some(e => e.status === 'eingereicht') ?? false

  return (
    <Modal open onClose={onClose} title={a ? `${a.kind.vorname} ${a.kind.nachname}` : 'Kinderakte'} size="lg">
      {!a ? (
        <p className="text-sm text-gray-500 py-4">
          {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Akte wird geladen …</span>}
        </p>
      ) : auskunft ? (
        <Auskunftsblatt daten={auskunft} onZurueck={() => setAuskunft(null)} />
      ) : (
        <div className="space-y-6" data-kita="akte">
          {meldung && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="akte-meldung">{meldung}</p>
          )}

          {/*
            §308 Wartet eine Eintragung der Eltern, steht das OBEN — mit einem
            Sprung dorthin. Die Kontakte stehen am Ende der Akte, unter
            Stammdaten, Gruppe und Betreuungszeiten. Wer aus der Übersicht
            auf „prüfen" tippte, landete vor den Stammdaten und musste die
            wartende Eintragung erst suchen (gesehen auf dem Bildschirmfoto
            der Prüfung).
          */}
          {wartend > 0 && (
            <button type="button" data-kita="akte-wartet"
              onClick={() => document.querySelector('[data-kita="eintragung-wartet"]')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="w-full text-left rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 flex items-center gap-3">
              <AlertTriangle size={16} className="text-amber-700 shrink-0" />
              <span className="min-w-0 flex-1 text-sm text-amber-900">
                <strong>
                  {wartend === 1 ? 'Eine Abholperson wartet auf Bestätigung.' : `${wartend} Abholpersonen warten auf Bestätigung.`}
                </strong>{' '}
                Von den Eltern eingetragen — gilt erst, wenn du bestätigt hast.
              </span>
              <span className="text-xs font-semibold text-amber-900 underline shrink-0">Zur Eintragung</span>
            </button>
          )}

          {/*
            §360 Dasselbe für eine wartende Erklärung zum Heimweg: Sie steht
            unter Stammdaten, Gruppe und Betreuungszeiten. Teal wie der Block
            in der Übersicht, von dem aus man hierher kommt.
          */}
          {erklaerungWartet && (
            <button type="button" data-kita="akte-erklaerung-wartet"
              onClick={() => document.querySelector('[data-kita="erklaerung-wartet"]')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="w-full text-left rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-3 flex items-center gap-3">
              <FileSignature size={16} className="text-teal-700 shrink-0" />
              <span className="min-w-0 flex-1 text-sm text-teal-900">
                <strong>Eine Erklärung der Eltern zum Heimweg wartet.</strong>{' '}
                In der Akte gilt sie erst, wenn du sie übernommen hast.
              </span>
              <span className="text-xs font-semibold text-teal-900 underline shrink-0">Zur Erklärung</span>
            </button>
          )}

          {/* ── Stammdaten ── */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Stammdaten</h3>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Vorname" value={form.vorname} onChange={e => setForm(f => ({ ...f, vorname: e.target.value }))} />
              <Input label="Nachname" value={form.nachname} onChange={e => setForm(f => ({ ...f, nachname: e.target.value }))} />
              <Input label="Betreuung ab" type="date" value={form.betreuungVon} onChange={e => setForm(f => ({ ...f, betreuungVon: e.target.value }))} />
              <Input label="Betreuung bis" type="date" value={form.betreuungBis} onChange={e => setForm(f => ({ ...f, betreuungBis: e.target.value }))}
                hint="Leer, solange das Kind betreut wird." />
            </div>
            <Input label="Geburtsdatum (freiwillig)" type="date" value={form.geburtsdatum} onChange={e => setForm(f => ({ ...f, geburtsdatum: e.target.value }))} />
            <div>
              <label className="block text-sm font-semibold text-navy mb-1.5">Hinweis für die Gruppe</label>
              <textarea value={form.hinweis} onChange={e => setForm(f => ({ ...f, hinweis: e.target.value }))}
                rows={2} maxLength={500}
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-navy focus:outline-none focus:border-brand resize-none" />
            </div>
            <Button size="sm" onClick={() => aendern({
              vorname: form.vorname, nachname: form.nachname,
              geburtsdatum: form.geburtsdatum || null, betreuungVon: form.betreuungVon,
              betreuungBis: form.betreuungBis || null, hinweis: form.hinweis || null,
            }, 'Stammdaten gespeichert', 'stamm')}>
              Stammdaten speichern
            </Button>
          </section>

          {/* ── Gruppe ── */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Gruppe</h3>
            {!a.kind.unitId && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                Dieses Kind hat heute keine Gruppe und steht in keiner Tagesliste.
              </p>
            )}
            {/*
              §327 Am Telefon steht die Gruppe in einer eigenen Zeile. Vorher teilten sich Gruppe, Datum und Knopf
              EINE: Datum und Knopf nahmen sich, was sie brauchten, und für die Gruppe blieben dreißig Pixel — zu
              sehen war ein Pfeil, kein Name (gesehen auf dem Bildschirmfoto der Prüfung zur Kinderakte).
            */}
            <div className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_auto] gap-2 items-end" data-kita="gruppenwechsel">
              <div className="col-span-2 sm:col-span-1">
                <Select label="Gruppe" name="akte-gruppe" value={wechsel.unitId} onChange={e => setWechsel(w => ({ ...w, unitId: e.target.value }))}>
                  <option value="">bitte wählen</option>
                  {a.gruppen.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </Select>
              </div>
              <Input label="ab" type="date" value={wechsel.ab} onChange={e => setWechsel(w => ({ ...w, ab: e.target.value }))} />
              <Button size="sm" className="h-[42px]" disabled={!wechsel.unitId}
                onClick={() => aendern({ gruppe: wechsel }, 'Gruppe geändert', 'gruppe')}>
                Zuordnen
              </Button>
            </div>
            {a.verlauf.length > 0 && (
              <ul className="text-xs text-gray-500 space-y-0.5">
                {a.verlauf.map(v => (
                  <li key={v.id}>
                    {v.name}: {datumKurz(v.von)} – {v.bis ? datumKurz(v.bis) : 'heute'}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── Betreuungszeiten ── */}
          <section className="space-y-3" data-kita="zeiten">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Vereinbarte Betreuungszeiten</h3>
            <p className="text-xs text-gray-500" data-kita="zeiten-seit">
              {a.zeiten.length === 0
                ? a.zeitenSeit ? `Seit dem ${datumKurz(a.zeitenSeit)} sind keine Zeiten eingetragen.` : 'Noch keine Zeiten eingetragen.'
                : a.zeitenSeit ? `Diese Zeiten gelten seit dem ${datumKurz(a.zeitenSeit)}.` : 'Diese Zeiten gelten seit Beginn der Betreuung.'}
            </p>
            <p className="text-xs text-gray-500">
              An Tagen ohne Haken wird das Kind nicht erwartet. Ist gar nichts angehakt, gilt
              jeder Tag — damit kein Kind aus der Liste fällt, nur weil die Zeiten noch fehlen.
            </p>
            <div className="space-y-1.5">
              {WOCHENTAGE.map((name, i) => {
                const w = i + 1
                const z = zeiten[w] ?? { an: false, von: '08:00', bis: '16:00' }
                /*
                 * §327 Der Name des Wochentags hat eine FESTE Breite, die Uhrzeiten teilen sich am Telefon den Rest.
                 * Vorher durfte der Name schrumpfen — bis auf die Breite seines Wortes. „Donnerstag" ist länger
                 * als „Montag": Seine Zeile stand am Telefon nach rechts versetzt und ragte über den Rand.
                 */
                return (
                  <div key={w} className="flex items-center gap-2 sm:gap-3" data-zeit-zeile={w}>
                    <label className="flex items-center gap-2 w-[104px] sm:w-32 shrink-0 text-sm text-navy">
                      <input type="checkbox" checked={z.an} name={`zeit-an-${w}`}
                        onChange={e => setZeiten(x => ({ ...x, [w]: { ...z, an: e.target.checked } }))} />
                      {name}
                    </label>
                    <input type="time" value={z.von} disabled={!z.an} name={`zeit-von-${w}`} aria-label={`${name} von`}
                      onChange={e => setZeiten(x => ({ ...x, [w]: { ...z, von: e.target.value } }))}
                      className="h-9 px-2 min-w-0 flex-1 sm:flex-none rounded-lg border border-gray-200 text-sm text-navy disabled:opacity-40" />
                    <span className="text-gray-400">–</span>
                    <input type="time" value={z.bis} disabled={!z.an} name={`zeit-bis-${w}`} aria-label={`${name} bis`}
                      onChange={e => setZeiten(x => ({ ...x, [w]: { ...z, bis: e.target.value } }))}
                      className="h-9 px-2 min-w-0 flex-1 sm:flex-none rounded-lg border border-gray-200 text-sm text-navy disabled:opacity-40" />
                  </div>
                )
              })}
            </div>
            {/*
              §327 Ab wann die Änderung gilt. Beim ERSTEN Eintragen gibt es das Feld nicht: Die Zeiten gelten
              dann seit Beginn der Betreuung — eine abgelegte Fassung „bis gestern war nichts vereinbart" wäre
              fast immer falsch.
            */}
            {(() => {
              const erstesMal = a.zeiten.length === 0 && a.zeitenFrueher.length === 0
              return (
                <>
                  <div className="flex flex-wrap items-end gap-3">
                    {!erstesMal && (
                      <label className="block">
                        <span className="block text-sm font-semibold text-navy mb-1.5">Geänderte Zeiten gelten ab</span>
                        <input type="date" name="zeiten-ab" value={zeitenAb} max={a.heute}
                          onChange={e => setZeitenAb(e.target.value)}
                          className="h-[42px] px-3 rounded-xl border border-gray-200 text-sm text-navy" />
                      </label>
                    )}
                    <Button size="sm" className="h-[42px]" data-kita="zeiten-speichern" onClick={() => aendern({
                      zeiten: Object.entries(zeiten).filter(([, z]) => z.an)
                        .map(([w, z]) => ({ wochentag: Number(w), von: z.von, bis: z.bis })),
                      ...(erstesMal ? {} : { zeitenAb: zeitenAb || a.heute }),
                    }, 'Betreuungszeiten gespeichert', 'zeiten')}>
                      Zeiten speichern
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500" data-kita="zeiten-hinweis">
                    {erstesMal
                      ? 'Zum ersten Mal eingetragen, gelten die Zeiten seit Beginn der Betreuung.'
                      : 'Die bisherigen Zeiten bleiben in der Akte: Das Gruppenbuch und der Abgleich rechnen für die Tage davor '
                        + 'weiter mit ihnen. Eine Änderung für später lässt sich erst eintragen, wenn sie gilt.'}
                  </p>
                </>
              )
            })()}
            {a.zeitenFrueher.length > 0 && (
              <div className="space-y-1" data-kita="zeiten-frueher">
                <p className="text-xs font-semibold text-gray-500">Früher vereinbart</p>
                <ul className="text-xs text-gray-500 space-y-0.5">
                  {a.zeitenFrueher.map((f, i) => {
                    const aelter = a.zeitenFrueher[i + 1]
                    return (
                      <li key={f.id} data-frueher-bis={f.gueltigBis}>
                        {aelter ? `${datumKurz(tagPlus(aelter.gueltigBis, 1))} – ${datumKurz(f.gueltigBis)}` : `bis ${datumKurz(f.gueltigBis)}`}
                        : {wocheKurz(f.zeiten)}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </section>

          {/* ── §351 Der feste Heimweg ── */}
          <Kinderheimweg kindId={a.kind.id} vorname={a.kind.vorname} heimweg={a.heimweg ?? []} fassung={a.heimwegFassung ?? ''}
            einlesen={heimwegEinlesen} betreuungstage={a.zeiten.map(z => z.wochentag)}
            beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} onGespeichert={() => laden()} />

          {/* ── §360 Was die Eltern zum Heimweg erklärt haben — direkt unter dem, was gilt ── */}
          <Kindererklaerungen vorname={a.kind.vorname} erklaerungen={a.erklaerungen ?? []} heimweg={a.heimweg ?? []}
            fassung={a.heimwegFassung ?? ''} beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute}
            onEntschieden={geaendert => laden(geaendert ? ['heimweg'] : [])} />

          {/* ── §392 Der Chip, mit dem sich das Kind am Tablet der Gruppe selbst anmeldet ── */}
          <Kinderchip kindId={a.kind.id} vorname={a.kind.vorname} chip={a.chip ?? null}
            beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} onGespeichert={() => laden()} />

          {/* ── §397 Das Verbandbuch dieses Kindes — lädt erst beim Öffnen, jedes Öffnen steht im Zugriffsprotokoll ── */}
          <Aktenverbandbuch kind={{ id: a.kind.id, vorname: a.kind.vorname, nachname: a.kind.nachname }} heute={a.heute} />

          {/* ── §371 Wozu die Eltern eingewilligt haben — nur zum Lesen ── */}
          <Kindereinwilligungen vorname={a.kind.vorname} einwilligungen={a.einwilligungen ?? []}
            beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} geladenUm={geladenUm} />

          {/* ── §327 Anwesenheit ── */}
          <Kinderverlauf kindId={a.kind.id} startMonat={verlaufMonat} />

          {/* ── §328 Weitere Angaben: die freien Felder des Trägers ── */}
          <Kinderangaben kindId={a.kind.id} angaben={a.angaben ?? []} heute={a.heute}
            beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} onGespeichert={() => laden()} />

          {/* ── Kontakte ── */}
          <Kontakte akte={a} onGeaendert={() => laden()} />

          {/* ── Auskunft und Ende ── */}
          <section className="space-y-3 border-t border-gray-100 pt-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Auskunft und Löschung</h3>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" className="border border-gray-200" data-kita="auskunft"
                onClick={async () => {
                  const r = await anfrage(`/api/kita/kinder/${kindId}/auskunft`, 'GET')
                  if (r.ok) setAuskunft(r.body)
                  else setMeldung(fehlertext(r.body, 'Die Auskunft konnte nicht erstellt werden.'))
                }}>
                <FileText size={15} /> Auskunft für die Eltern erstellen
              </Button>
              {!a.kind.hatAufenthalte && (
                <Button size="sm" variant="ghost" className="border border-red-200 text-red-700"
                  onClick={async () => {
                    if (!window.confirm(`${a.kind.vorname} ${a.kind.nachname} wurde irrtümlich angelegt und soll restlos entfernt werden?`)) return
                    const r = await anfrage(`/api/kita/kinder/${kindId}`, 'DELETE')
                    if (r.ok) { showToast('Kind entfernt', 'success'); onClose() }
                    else setMeldung(fehlertext(r.body, 'Das Kind konnte nicht entfernt werden.'))
                  }}>
                  <Trash2 size={15} /> Irrtümlich angelegt — entfernen
                </Button>
              )}
            </div>
            <p className="text-xs text-gray-400">
              {a.kind.hatAufenthalte
                ? 'Dieses Kind war bereits in der Einrichtung. Seine Anwesenheiten gehören zu den Unterlagen über die Belegung; es lässt sich nicht löschen. Mit „Betreuung bis" endet die Betreuung, und die Löschfristen laufen von selbst.'
                : 'Solange es keinen einzigen Aufenthalt gibt, lässt sich ein irrtümlich angelegtes Kind restlos entfernen.'}
            </p>
          </section>
        </div>
      )}
    </Modal>
  )
}

// ── Kontakte ────────────────────────────────────────────────────────────────

function Kontakte({ akte, onGeaendert }: { akte: Akte; onGeaendert: () => Promise<void> }) {
  const { showToast } = useToast()
  const leer = {
    name: '', verhaeltnis: '', telefon: '', sorgeberechtigt: false, abholberechtigt: false,
    notfallkontakt: false, abholenVon: akte.heute, abholenBis: tagPlus(akte.heute, 180),
  }
  const [neu, setNeu] = useState(false)
  const [f, setF] = useState(leer)
  const [fehler, setFehler] = useState('')

  const brauchtVollmacht = f.abholberechtigt && !f.sorgeberechtigt

  const speichern = async () => {
    setFehler('')
    const r = await anfrage(`/api/kita/kinder/${akte.kind.id}/kontakte`, 'POST', {
      name: f.name, verhaeltnis: f.verhaeltnis || null, telefon: f.telefon || null,
      sorgeberechtigt: f.sorgeberechtigt, abholberechtigt: f.abholberechtigt,
      notfallkontakt: f.notfallkontakt,
      ...(brauchtVollmacht ? { abholenVon: f.abholenVon, abholenBis: f.abholenBis } : {}),
    })
    if (r.ok) { setNeu(false); setF(leer); showToast('Kontakt eingetragen', 'success'); await onGeaendert() }
    else setFehler(fehlertext(r.body, 'Der Kontakt konnte nicht gespeichert werden.'))
  }

  const aktion = async (id: string, was: 'widerrufen' | 'bestaetigen' | 'loeschen') => {
    const r = was === 'loeschen'
      ? await anfrage(`/api/kita/kontakte/${id}`, 'DELETE')
      : await anfrage(`/api/kita/kontakte/${id}`, 'PATCH', { aktion: was })
    if (r.ok) await onGeaendert()
    else showToast(fehlertext(r.body, 'Das hat nicht geklappt.'), 'error')
  }

  return (
    <section className="space-y-3" data-kita="kontakte">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        Sorgeberechtigte, Abholberechtigte, Notfallkontakte
      </h3>

      {akte.kontakte.length === 0 && !neu && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          Für dieses Kind ist niemand eingetragen. An der Tür ist dann niemand bestätigt, der
          es abholen darf.
        </p>
      )}

      <div className="space-y-2">
        {akte.kontakte.map(c => (
          <div key={c.id} data-kontakt={c.id}
            className={`rounded-xl border px-3.5 py-3 ${c.status === 'widerrufen' ? 'border-gray-100 bg-gray-50 opacity-60' : 'border-gray-200'}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy">
                  {c.name}
                  {c.verhaeltnis && <span className="font-normal text-gray-500"> · {c.verhaeltnis}</span>}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                  {c.telefon && <span className="flex items-center gap-1"><Phone size={11} /> {c.telefon}</span>}
                  {c.sorgeberechtigt && <span>sorgeberechtigt</span>}
                  {c.notfallkontakt && <span>Notfallkontakt</span>}
                  {c.abholberechtigt && !c.sorgeberechtigt && (
                    <span>Vollmacht {datumKurz(c.abholenVon)} – {datumKurz(c.abholenBis)}</span>
                  )}
                </p>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg shrink-0 ${
                c.status === 'widerrufen' ? 'bg-gray-200 text-gray-600'
                  : c.status === 'gemeldet' ? 'bg-amber-50 text-amber-800'
                    : c.darfHeuteAbholen ? 'bg-teal-50 text-teal-700' : 'bg-gray-100 text-gray-600'}`}>
                {c.status === 'widerrufen' ? 'widerrufen'
                  : c.status === 'gemeldet' ? 'wartet auf Bestätigung'
                    : c.darfHeuteAbholen ? 'darf heute abholen' : 'holt nicht ab'}
              </span>
            </div>
            {c.status === 'gemeldet' && (
              /*
               * §308 Von den Eltern eingetragen. Zwei Antworten, und keine
               * dritte: bestätigen oder ablehnen. „Widerrufen" gibt es hier
               * nicht — widerrufen wird, was einmal gegolten hat; diese
               * Eintragung hat noch nie gegolten.
               */
              <div className="mt-2.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 space-y-2"
                data-kita="eintragung-wartet">
                <p className="text-xs text-amber-900">
                  Von den Eltern eingetragen. Gilt erst nach deiner Bestätigung — bis dahin
                  steht {c.name} in keiner Gruppenliste. Im Zweifel bei den Sorgeberechtigten
                  nachfragen, bevor du bestätigst.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" data-kita="kontakt-bestaetigen"
                    onClick={() => aktion(c.id, 'bestaetigen')}>
                    <Check size={14} /> Bestätigen
                  </Button>
                  <Button size="sm" variant="ghost" className="border border-gray-200 bg-white"
                    data-kita="kontakt-ablehnen"
                    onClick={() => {
                      if (window.confirm(`Die Eintragung „${c.name}" ablehnen? Die Eltern werden benachrichtigt.`)) void aktion(c.id, 'loeschen')
                    }}>
                    <X size={14} /> Ablehnen
                  </Button>
                </div>
              </div>
            )}
            {c.status === 'bestaetigt' && (
              <div className="flex gap-3 mt-2 text-xs font-semibold">
                <button className="text-red-700 flex items-center gap-1" data-kita="widerrufen"
                  onClick={() => {
                    if (window.confirm(`${c.name} wird sofort widerrufen und darf das Kind nicht mehr abholen. Fortfahren?`)) void aktion(c.id, 'widerrufen')
                  }}>
                  <X size={12} /> Widerrufen
                </button>
                <button className="text-gray-500 flex items-center gap-1" onClick={() => aktion(c.id, 'loeschen')}>
                  <Trash2 size={12} /> Falsch eingetragen — löschen
                </button>
              </div>
            )}
            <Elternzugang kontakt={c} vorname={akte.kind.vorname} onGeaendert={onGeaendert} />
          </div>
        ))}
      </div>

      {neu ? (
        <div className="rounded-xl border border-gray-200 p-3.5 space-y-3" data-kita="kontakt-neu">
          {fehler && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{fehler}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Name" name="kontakt-name" value={f.name} onChange={e => setF(x => ({ ...x, name: e.target.value }))} />
            <Input label="Verhältnis zum Kind" value={f.verhaeltnis} placeholder="Mutter, Großvater, Nachbarin …"
              onChange={e => setF(x => ({ ...x, verhaeltnis: e.target.value }))} />
          </div>
          <Input label="Telefon" name="kontakt-telefon" value={f.telefon} onChange={e => setF(x => ({ ...x, telefon: e.target.value }))} />
          <div className="space-y-1.5">
            {([
              ['sorgeberechtigt', 'Sorgeberechtigt', 'darf immer abholen — das Recht kommt aus der Sorge, nicht aus einer Vollmacht'],
              ['abholberechtigt', 'Abholberechtigt mit Vollmacht', 'darf im genannten Zeitraum abholen'],
              ['notfallkontakt', 'Notfallkontakt', 'wird angerufen, wenn etwas ist — braucht eine Telefonnummer'],
            ] as const).map(([feld, titel, text]) => (
              <label key={feld} className="flex items-start gap-2.5 text-sm text-navy">
                <input type="checkbox" className="mt-1" name={`kontakt-${feld}`} checked={f[feld]}
                  onChange={e => setF(x => ({ ...x, [feld]: e.target.checked }))} />
                <span><strong>{titel}</strong><span className="text-gray-500"> — {text}</span></span>
              </label>
            ))}
          </div>
          {brauchtVollmacht && (
            <div className="grid grid-cols-2 gap-3">
              <Input label="Vollmacht gilt ab" type="date" value={f.abholenVon} onChange={e => setF(x => ({ ...x, abholenVon: e.target.value }))} />
              <Input label="bis einschließlich" type="date" value={f.abholenBis} onChange={e => setF(x => ({ ...x, abholenBis: e.target.value }))}
                hint="Höchstens ein Jahr. Danach wird neu bestätigt." />
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" onClick={speichern} data-kita="kontakt-speichern">Eintragen</Button>
            <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => { setNeu(false); setFehler('') }}>Abbrechen</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => setNeu(true)} data-kita="kontakt-hinzu">
          <Plus size={15} /> Kontakt eintragen
        </Button>
      )}
    </section>
  )
}

/**
 * §305 Der Eltern-Zugang eines Kontakts — einladen, erneut einladen, entziehen.
 *
 * Steht nur bei bestätigten Sorgeberechtigten. Eine Abholberechtigte holt
 * ab; sie meldet das Kind nicht ab und trägt keine weiteren Abholer ein.
 *
 * WAS DIE LEITUNG HIER NICHT ZU SEHEN BEKOMMT
 * Den Verweis aus der Einladung. Er beweist, dass sein Empfänger das
 * Postfach lesen kann — stünde er auch hier, bewiese er das nicht mehr.
 */
function Elternzugang({ kontakt, vorname, onGeaendert }: {
  kontakt: Kontakt; vorname: string; onGeaendert: () => Promise<void>
}) {
  const { showToast } = useToast()
  const z = kontakt.zugang
  const [offen, setOffen] = useState(false)
  const [email, setEmail] = useState(z.email ?? '')
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)

  if (!z.moeglich && z.stand === 'keiner') return null

  const einladen = async () => {
    setFehler(''); setSendet(true)
    const r = await anfrage(`/api/kita/kontakte/${kontakt.id}/zugang`, 'POST', { email })
    setSendet(false)
    if (!r.ok) { setFehler(fehlertext(r.body, 'Die Einladung konnte nicht verschickt werden.')); return }
    setOffen(false)
    // Nicht zugestellt ist kein Erfolg — auch wenn die Einladung gespeichert ist.
    if (r.body.gesendet === false) showToast(r.body.hinweis ?? 'Die E-Mail konnte nicht zugestellt werden.', 'error')
    else showToast('Einladung verschickt', 'success')
    await onGeaendert()
  }
  const entziehen = async () => {
    const r = await anfrage(`/api/kita/kontakte/${kontakt.id}/zugang`, 'DELETE')
    if (r.ok) {
      showToast(z.stand === 'verknuepft' ? 'Zugang entzogen' : 'Einladung zurückgezogen', 'success')
      await onGeaendert()
    } else showToast(fehlertext(r.body, 'Das hat nicht geklappt.'), 'error')
  }

  return (
    <div className="mt-2.5 pt-2.5 border-t border-gray-100 space-y-2" data-kita="elternzugang" data-zugang={z.stand}>
      <div className="flex items-start gap-2 text-xs">
        <Smartphone size={13} className={`shrink-0 mt-0.5 ${z.stand === 'verknuepft' ? 'text-teal-600' : 'text-gray-400'}`} />
        <p className="min-w-0 flex-1 text-gray-600">
          {z.stand === 'verknuepft' && <>Hat einen <strong className="text-navy">Eltern-Zugang</strong>{z.email ? ` (${z.email})` : ''}.</>}
          {z.stand === 'eingeladen' && <>Eingeladen{z.email ? ` an ${z.email}` : ''} — die Einladung gilt bis {datumKurz(z.gueltigBis?.slice(0, 10) ?? null)}.</>}
          {z.stand === 'abgelaufen' && <>Die Einladung{z.email ? ` an ${z.email}` : ''} wurde nicht angenommen und ist abgelaufen.</>}
          {z.stand === 'keiner' && <>Kein Eltern-Zugang. Mit einem Zugang kann {kontakt.name} {vorname} selbst an- und abmelden.</>}
        </p>
      </div>

      {offen ? (
        <div className="space-y-2" data-kita="zugang-formular">
          <Input label="E-Mail-Adresse" type="email" name="zugang-email" value={email}
            onChange={e => setEmail(e.target.value)} autoComplete="off"
            hint={`In der E-Mail steht der Name der Einrichtung, nicht der von ${vorname} — falls sich jemand vertippt.`} />
          {fehler && <p className="text-xs text-red-700">{fehler}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" disabled={sendet || !email.trim()} onClick={einladen}
              data-kita="zugang-senden">
              <Mail size={14} /> {sendet ? 'Wird verschickt …' : 'Einladung verschicken'}
            </Button>
            <Button size="sm" variant="ghost" className="border border-gray-200"
              onClick={() => { setOffen(false); setFehler('') }}>Abbrechen</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          {z.stand !== 'verknuepft' && z.moeglich && (
            <button className="text-brand-dark flex items-center gap-1" data-kita="zugang-einladen"
              onClick={() => setOffen(true)}>
              <Mail size={12} /> {z.stand === 'keiner' ? 'Zugang einladen' : 'Erneut einladen'}
            </button>
          )}
          {z.stand !== 'keiner' && (
            <button className="text-red-700 flex items-center gap-1" data-kita="zugang-entziehen"
              onClick={() => {
                const frage = z.stand === 'verknuepft'
                  ? `${kontakt.name} verliert sofort den Zugang zur App. Fortfahren?`
                  : 'Die Einladung zurückziehen? Der Verweis in der E-Mail gilt dann nicht mehr.'
                if (window.confirm(frage)) void entziehen()
              }}>
              <X size={12} /> {z.stand === 'verknuepft' ? 'Zugang entziehen' : 'Einladung zurückziehen'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Die Auskunft ────────────────────────────────────────────────────────────

/**
 * Die Auskunft, lesbar und druckbar. Bewusst keine Tabelle aus
 * Datenbankspalten: Sie geht an Eltern, nicht an eine Behörde.
 */
function Auskunftsblatt({ daten, onZurueck }: { daten: Record<string, any>; onZurueck: () => void }) {
  return (
    <div className="space-y-5" data-kita="auskunftsblatt">
      <div className="flex gap-2 print:hidden">
        <Button size="sm" variant="ghost" className="border border-gray-200" onClick={onZurueck}>Zurück zur Akte</Button>
        <Button size="sm" onClick={() => window.print()}><Printer size={15} /> Drucken</Button>
      </div>
      <div>
        <p className="text-xs text-gray-500">{daten.einrichtung}</p>
        <h3 className="text-lg font-bold text-navy">
          Auskunft nach Art. 15 DSGVO — {daten.kind?.vorname} {daten.kind?.nachname}
        </h3>
        <p className="text-xs text-gray-500" data-kita="auskunft-erstellt">erstellt am {daten.erstellt}</p>
      </div>
      {(daten.bloecke ?? []).map((b: any) => (
        <section key={b.id} className="space-y-1.5 break-inside-avoid">
          <h4 className="font-bold text-navy text-sm">{b.bezeichnung} ({b.anzahl})</h4>
          <p className="text-xs text-gray-500">{b.beschreibung}</p>
          <p className="text-xs text-gray-500">
            <strong>Löschung:</strong> {b.wann}{b.grundlage ? ` (${b.grundlage})` : ''}
          </p>
          <div className="space-y-1.5">
            {/*
              §327 Namen und Werte schreibt der Server (`auskunftsworte.ts`) — mit der Uhr des Betriebs, nicht
              mit der Sprache und Zeitzone des Geräts, an dem die Leitung gerade sitzt.
            */}
            {(b.zeilen ?? []).map((zeile: { name: string; wert: string }[], i: number) => (
              <dl key={i} className="grid grid-cols-[minmax(110px,auto)_1fr] gap-x-3 gap-y-0.5 text-xs bg-gray-50 rounded-lg px-3 py-2">
                {zeile.map((f, n) => (
                  <div key={n} className="contents">
                    <dt className="text-gray-500">{f.name}</dt>
                    <dd className="text-navy">{f.wert}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
        </section>
      ))}
      {daten.ohneDaten?.length > 0 && (
        <p className="text-xs text-gray-500">
          <strong>Dazu ist nichts gespeichert:</strong> {daten.ohneDaten.join(', ')}.
        </p>
      )}
      <ul className="text-xs text-gray-500 list-disc pl-4 space-y-0.5">
        {(daten.hinweise ?? []).map((h: string) => <li key={h}>{h}</li>)}
      </ul>
    </div>
  )
}
