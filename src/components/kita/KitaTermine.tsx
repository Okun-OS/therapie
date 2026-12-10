'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import {
  TEILNAHMEN, TEILNAHME_TEXT, TERMIN, TERMINARTEN, TERMINART_TEXT, WIEDERHOLUNGEN, WIEDERHOLUNG_TEXT, tagPlus,
} from '@/lib/kita/termine'
import { Terminliste, type Terminanzeige } from './Terminliste'
import { Teilnehmerliste } from './Teilnehmerliste'
import { ElternpostHaken } from './ElternpostHaken'
import { postAus, postInWorten, POST_MELDUNG_MS } from '@/lib/kita/elternnachricht'

/**
 * §346 Die Termine der Einrichtung — für die Leitung zum Pflegen, für das
 * Team zum Lesen.
 *
 * EINE DATEI FÜR BEIDE
 * Ob jemand anlegen und ändern darf, sagt der Server (`darfSchreiben`); die
 * Knöpfe richten sich danach. Entschieden wird trotzdem beim Schreiben — ein
 * Knopf, der zu Unrecht da wäre, liefe in ein 403 und nicht in einen Termin.
 *
 * `kompakt` ist die Fassung auf dem Telefon der Fachkraft: die nächsten paar
 * Termine, der Rest auf einen Tipp.
 *
 * WAS HIER NICHT STEHT: ein Kind. Ein Termin gilt einem Haus oder Gruppen;
 * wer an einer AG teilnimmt, gehört in die Akte des Kindes und nicht in einen
 * Text, den alle Eltern der Gruppe lesen. Steht im Text der Nachname eines
 * Kindes, fragt die Maske nach, bevor sie speichert.
 */

interface Zeile extends Terminanzeige {
  datum: string
  serieBis: string | null
  fuerEltern: boolean
  locationId: string
  unitIds: string[]
  gruppen: { id: string; name: string }[]
  /** §353 `auswahl`: Der Termin führt eine Liste. */
  teilnahme: string
  teilnehmer: number | null
}
interface Daten {
  heute: string
  von: string
  bis: string
  standorte: { id: string; name: string }[]
  gruppen: { id: string; name: string; locationId: string }[]
  darfSchreiben: boolean
  termine: Zeile[]
}
interface Maske {
  /** `null`: ein neuer Termin. */
  id: string | null
  locationId: string
  art: string
  titel: string
  beschreibung: string
  ort: string
  datum: string
  bisDatum: string
  von: string
  bis: string
  wiederholung: string
  serieBis: string
  fuerEltern: boolean
  unitIds: string[]
  /** §353 alle | auswahl */
  teilnahme: string
  /** §353 Wie es war, als die Maske aufging: Führte der Termin schon eine Liste, und wie viele standen darauf? */
  warAlle: boolean
  aufListe: number
  /** §354 Der Haken „Eltern eine E-Mail schicken" — nur bei einem NEUEN Termin, von Haus aus aus. */
  benachrichtigen: boolean
}
type Zeitraum = 'voraus' | 'jahr' | 'zurueck'

/**
 * §354 Wann die Maske den Haken „Eltern eine E-Mail schicken" zeigt: bei
 * einem NEUEN Termin, den die Eltern sehen und der alle betrifft, für die er
 * gilt. Ein Termin mit Teilnehmerliste hat beim Anlegen noch niemanden
 * darauf — dort steht der Haken in der Liste.
 */
const postMoeglich = (m: Maske) => !m.id && m.fuerEltern && m.teilnahme === 'alle'

const LEER: Record<Zeitraum, string> = {
  voraus: 'In den nächsten vier Monaten steht nichts an.',
  jahr: 'Im nächsten Jahr steht nichts an.',
  zurueck: 'In den letzten zwölf Monaten stand hier kein Termin.',
}
/** So viele Zeilen zeigt die kompakte Fassung, bevor jemand „alle" antippt. */
const KOMPAKT_ZEILEN = 5

async function anfrage(pfad: string, methode: string, daten?: unknown) {
  try {
    const r = await fetch(pfad, {
      method: methode, headers: { 'Content-Type': 'application/json' },
      body: daten === undefined ? undefined : JSON.stringify(daten),
    })
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    // Das Kennwort, aus dem `fehlertext` den Satz für „keine Verbindung" macht.
    return { ok: false, status: 0, body: { error: 'offline' } as Record<string, any> }
  }
}

const knopf = 'text-sm font-semibold'

export function KitaTermine({ kompakt = false }: { kompakt?: boolean }) {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  /** Die Edition ist für dieses Konto zu — in der kompakten Fassung steht dann nichts, der Grund steht darüber. */
  const [zu, setZu] = useState(false)
  const [zeitraum, setZeitraum] = useState<Zeitraum>('voraus')
  const [haus, setHaus] = useState('')
  const [alle, setAlle] = useState(false)
  const [maske, setMaske] = useState<Maske | null>(null)
  const [maskenfehler, setMaskenfehler] = useState('')
  const [rueckfrage, setRueckfrage] = useState('')
  const [sendet, setSendet] = useState(false)
  const [loeschen, setLoeschen] = useState<Zeile | null>(null)
  // §353 Der Termin, dessen Teilnehmerliste offen ist.
  const [liste, setListe] = useState<string | null>(null)
  // Der Tag des Servers — nach ihm rechnen sich die Zeiträume, nicht nach der Uhr des Geräts.
  const heute = useRef<string | null>(null)

  const laden = useCallback(async (z: Zeitraum) => {
    let pfad = '/api/kita/termine'
    if (heute.current && z === 'jahr') pfad += `?bis=${tagPlus(heute.current, 365)}`
    if (heute.current && z === 'zurueck') {
      pfad += `?von=${tagPlus(heute.current, -365)}&bis=${tagPlus(heute.current, -1)}`
    }
    const r = await anfrage(pfad, 'GET')
    if (r.ok) {
      heute.current = r.body.heute
      setD(r.body as Daten); setFehler(''); setZu(false)
    } else {
      setZu(r.status === 403)
      setFehler(fehlertext(r.body, 'Die Termine konnten nicht geladen werden.'))
    }
  }, [])
  useEffect(() => { void laden(zeitraum) }, [laden, zeitraum])

  if (!d) {
    // Auf der Seite der Fachkraft steht über dieser Liste schon, warum die Edition zu ist.
    if (kompakt && zu) return null
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="termine">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const mehrereHaeuser = d.standorte.length > 1
  const hausName = (id: string) => d.standorte.find(s => s.id === id)?.name ?? ''
  let zeilen: Terminanzeige[] = d.termine
    .filter(t => !haus || t.locationId === haus)
    .map(t => (mehrereHaeuser && !haus ? { ...t, haus: hausName(t.locationId) } : t))
  // Rückblickend das Jüngste zuerst.
  if (zeitraum === 'zurueck') zeilen = [...zeilen].reverse()
  const gekuerzt = kompakt && !alle && zeilen.length > KOMPAKT_ZEILEN
  const sichtbar = gekuerzt ? zeilen.slice(0, KOMPAKT_ZEILEN) : zeilen

  const neu = () => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({
      id: null, locationId: haus || d.standorte[0]?.id || '', art: 'termin', titel: '', beschreibung: '', ort: '',
      datum: d.heute, bisDatum: '', von: '', bis: '', wiederholung: 'keine', serieBis: '', fuerEltern: true, unitIds: [],
      teilnahme: 'alle', warAlle: true, aufListe: 0, benachrichtigen: false,
    })
  }
  const bearbeiten = (t: Zeile) => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({
      id: t.id, locationId: t.locationId, art: t.art, titel: t.titel, beschreibung: t.beschreibung ?? '',
      ort: t.ort ?? '',
      // Der erste Tag des TERMINS — bei einer Serie nicht der Tag der Zeile, auf die geklickt wurde.
      datum: t.datum, bisDatum: t.wiederholung === 'keine' ? t.bisTag ?? '' : '',
      von: t.von ?? '', bis: t.bis ?? '', wiederholung: t.wiederholung, serieBis: t.serieBis ?? '',
      fuerEltern: t.fuerEltern,
      // Nur Gruppen, die es noch gibt — eine aufgelöste lässt sich nicht wieder ankreuzen.
      unitIds: t.gruppen.map(g => g.id),
      teilnahme: t.teilnahme === 'alle' ? 'alle' : 'auswahl', warAlle: t.teilnahme === 'alle', aufListe: t.teilnehmer ?? 0,
      benachrichtigen: false,
    })
  }
  const speichern = async (trotzdem: boolean) => {
    if (!maske) return
    setSendet(true); setMaskenfehler('')
    const rumpf = {
      art: maske.art, titel: maske.titel, beschreibung: maske.beschreibung, ort: maske.ort,
      datum: maske.datum, bisDatum: maske.wiederholung === 'keine' ? maske.bisDatum : '',
      von: maske.von, bis: maske.bis, wiederholung: maske.wiederholung,
      serieBis: maske.wiederholung === 'keine' ? '' : maske.serieBis,
      fuerEltern: maske.fuerEltern, unitIds: maske.unitIds, teilnahme: maske.teilnahme,
      ...(trotzdem ? { trotzdem: true } : {}),
    }
    const r = maske.id
      ? await anfrage(`/api/kita/termine/${maske.id}`, 'PATCH', rumpf)
      : await anfrage('/api/kita/termine', 'POST', {
        ...rumpf, locationId: maske.locationId,
        /*
         * §354 Nur, wenn der Haken zu sehen WAR: Wer ihn setzt und danach
         * „Eltern sehen diesen Termin" herausnimmt, hat ihn nicht mehr vor
         * Augen — und der Server lehnte den Widerspruch ab.
         */
        ...(postMoeglich(maske) && maske.benachrichtigen ? { benachrichtigen: true } : {}),
      })
    setSendet(false)
    if (!r.ok) {
      if (r.body.grund === 'name_im_text') {
        setRueckfrage(fehlertext(r.body, 'Im Termin steht der Name eines Kindes.'))
      } else {
        setRueckfrage('')
        setMaskenfehler(fehlertext(r.body, 'Der Termin konnte nicht gespeichert werden.'))
      }
      return
    }
    // §354 Was aus der E-Mail geworden ist, steht im selben Satz — auch, wenn niemand eine bekam.
    const post = postInWorten(postAus(r.body.nachricht))
    showToast(`${maske.id ? 'Termin geändert' : 'Termin angelegt'}${post.text ? `. ${post.text}` : ''}`, post.gut ? 'success' : 'error', post.text ? POST_MELDUNG_MS : undefined)
    /*
     * §353 Ein Termin mit Liste ist erst fertig, wenn jemand daraufsteht.
     * Nach dem Anlegen — und wenn er gerade erst einer mit Liste geworden
     * ist — geht die Liste deshalb gleich auf. Sonst stünde die AG da, kein
     * Kind nähme teil, und kein Elternteil sähe sie; dass danach noch ein
     * zweiter Schritt kommt, müsste man wissen.
     */
    const id = maske.id ?? (typeof r.body.id === 'string' ? r.body.id : null)
    const gleichZurListe = maske.teilnahme !== 'alle' && maske.warAlle && !!id
    setMaske(null); setRueckfrage('')
    await laden(zeitraum)
    if (gleichZurListe) setListe(id)
  }
  const ausfall = async (t: Zeile, faelltAus: boolean) => {
    const r = await anfrage(`/api/kita/termine/${t.id}`, 'PATCH', { ausfall: t.tag, faelltAus })
    if (r.ok) {
      showToast(faelltAus ? 'Der Tag fällt aus' : 'Der Tag findet statt', 'success')
      await laden(zeitraum)
    } else showToast(fehlertext(r.body, 'Das hat nicht geklappt.'), 'error')
  }
  const entfernen = async () => {
    if (!loeschen) return
    const r = await anfrage(`/api/kita/termine/${loeschen.id}`, 'DELETE')
    setLoeschen(null)
    if (r.ok) { showToast('Termin gelöscht', 'success'); await laden(zeitraum) }
    else showToast(fehlertext(r.body, 'Der Termin konnte nicht gelöscht werden.'), 'error')
  }

  const feld = <K extends keyof Maske>(name: K, wert: Maske[K]) => {
    // Jede Änderung nimmt die Rückfrage zurück: Sie galt dem Text, wie er war.
    setRueckfrage('')
    setMaske(m => (m ? { ...m, [name]: wert } : m))
  }
  const gruppenImHaus = maske ? d.gruppen.filter(g => g.locationId === maske.locationId) : []
  const serie = !!maske && maske.wiederholung !== 'keine'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="termine">
      <div className="flex items-start gap-3">
        <CalendarDays size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Termine</h2>
          <p className="text-sm text-gray-600 mt-1">
            {kompakt
              ? 'Was in deinem Haus ansteht — Elternabende, Feste, Ausflüge, AGs und Schließzeiten.'
              : 'Elternabende, Feste, Ausflüge und AGs — für das ganze Haus oder einzelne Gruppen. Eltern '
                + 'sehen, was ihre Kinder betrifft; was nur das Team angeht, bleibt im Team.'}
          </p>
        </div>
        {d.darfSchreiben && !kompakt && (
          <Button size="sm" onClick={neu} data-kita="termin-neu" className="shrink-0">
            <Plus size={16} className="mr-1" /> Neuer Termin
          </Button>
        )}
      </div>

      {!kompakt && (
        <div className="flex flex-wrap gap-3">
          <Select
            id="termine-zeitraum" aria-label="Zeitraum" value={zeitraum} containerClassName="w-full sm:w-60"
            onChange={e => setZeitraum(e.target.value as Zeitraum)}
          >
            <option value="voraus">Die nächsten vier Monate</option>
            <option value="jahr">Das nächste Jahr</option>
            <option value="zurueck">Die letzten zwölf Monate</option>
          </Select>
          {mehrereHaeuser && (
            <Select
              id="termine-haus" aria-label="Haus" value={haus} containerClassName="w-full sm:w-60"
              onChange={e => setHaus(e.target.value)}
            >
              <option value="">Alle Häuser</option>
              {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
        </div>
      )}

      {fehler && <p className="text-sm text-red-700" role="alert">{fehler}</p>}

      <Terminliste
        termine={sichtbar} heute={d.heute} leer={LEER[zeitraum]}
        aktionen={d.darfSchreiben && !kompakt ? t => {
          const z = t as Zeile
          return (
            <>
              <button type="button" className={`${knopf} text-teal-700`} data-kita="termin-bearbeiten"
                onClick={() => bearbeiten(z)}>
                Bearbeiten
              </button>
              {z.teilnahme !== 'alle' && (
                <button type="button" className={`${knopf} text-violet-700`} data-kita="termin-teilnehmerliste"
                  onClick={() => setListe(z.id)}>
                  Teilnehmerliste
                </button>
              )}
              {z.wiederholung !== 'keine' && (
                <button type="button" className={`${knopf} text-gray-600`} data-kita="termin-ausfall"
                  onClick={() => void ausfall(z, !z.faelltAus)}>
                  {z.faelltAus ? 'Findet doch statt' : 'Dieser Tag fällt aus'}
                </button>
              )}
              <button type="button" className={`${knopf} text-rose-700`} data-kita="termin-loeschen"
                onClick={() => setLoeschen(z)}>
                Löschen
              </button>
            </>
          )
        } : undefined}
      />
      {gekuerzt && (
        <button type="button" className={`${knopf} text-teal-700`} data-kita="termine-alle" onClick={() => setAlle(true)}>
          Alle {zeilen.length} Termine zeigen
        </button>
      )}
      {!kompakt && zeilen.some(t => t.quelle === 'schliesszeit') && (
        <p className="text-xs text-gray-500">
          Die Schließzeiten des Hauses stehen hier mit — zum Lesen. Sie sind kein Termin dieser Liste und
          lassen sich hier nicht ändern.
        </p>
      )}

      <Modal
        open={!!maske} onClose={() => setMaske(null)} size="lg" schliesstAmRand={false}
        title={maske?.id ? 'Termin ändern' : 'Neuer Termin'}
      >
        {maske && (
          <form
            className="space-y-4" data-kita="termin-maske"
            onSubmit={e => { e.preventDefault(); void speichern(false) }}
          >
            {serie && maske.id && (
              <p className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                Sie ändern die ganze Serie. Soll nur ein einzelner Tag ausfallen, geht das in der Liste —
                &bdquo;Dieser Tag fällt aus&ldquo;.
              </p>
            )}
            {mehrereHaeuser && (
              maske.id
                // Das Haus eines Termins ändert sich nicht — seine Gruppen hingen sonst an einem anderen.
                ? <p className="text-sm text-gray-600">Haus: <span className="font-semibold text-navy">{hausName(maske.locationId)}</span></p>
                : (
                  <Select id="termin-haus" label="Haus" value={maske.locationId}
                    onChange={e => setMaske(m => (m ? { ...m, locationId: e.target.value, unitIds: [] } : m))}>
                    {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                )
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input id="termin-titel" label="Titel" value={maske.titel} maxLength={TERMIN.titel.bis} required
                containerClassName="sm:col-span-2" placeholder="z. B. Elternabend der Bärengruppe"
                onChange={e => feld('titel', e.target.value)} />
              <Select id="termin-art" label="Art" value={maske.art} onChange={e => feld('art', e.target.value)}>
                {TERMINARTEN.map(a => <option key={a} value={a}>{TERMINART_TEXT[a]}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input id="termin-datum" label={serie ? 'Erster Tag' : 'Tag'} type="date" value={maske.datum} required
                onChange={e => feld('datum', e.target.value)} />
              {serie
                ? <Input id="termin-serie-bis" label="Serie bis" type="date" value={maske.serieBis} required
                    min={maske.datum} onChange={e => feld('serieBis', e.target.value)} />
                : <Input id="termin-bis-datum" label="Bis (mehrtägig)" type="date" value={maske.bisDatum}
                    min={maske.datum} onChange={e => feld('bisDatum', e.target.value)} />}
              <Input id="termin-von" label="Beginn" type="time" value={maske.von}
                onChange={e => feld('von', e.target.value)} />
              <Input id="termin-bis" label="Ende" type="time" value={maske.bis}
                onChange={e => feld('bis', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select id="termin-wiederholung" label="Wiederholung" value={maske.wiederholung}
                onChange={e => feld('wiederholung', e.target.value)}>
                {WIEDERHOLUNGEN.map(w => <option key={w} value={w}>{WIEDERHOLUNG_TEXT[w]}</option>)}
              </Select>
              <Input id="termin-ort" label="Ort" value={maske.ort} maxLength={TERMIN.ort.bis}
                placeholder="z. B. Turnhalle" onChange={e => feld('ort', e.target.value)} />
            </div>
            <Textarea id="termin-beschreibung" label="Beschreibung" value={maske.beschreibung} rows={3}
              maxLength={TERMIN.beschreibung.bis}
              hint="Was mitzubringen ist, wann Treffpunkt ist. Nichts über ein einzelnes Kind — den Text lesen alle, die der Termin betrifft."
              onChange={e => feld('beschreibung', e.target.value)} />

            <fieldset>
              <legend className="block text-sm font-semibold text-navy mb-1.5">Für wen</legend>
              {gruppenImHaus.length === 0
                ? <p className="text-sm text-gray-600">Für das ganze Haus — in diesem Haus gibt es keine Gruppen.</p>
                : (
                  <>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {gruppenImHaus.map(g => (
                        <label key={g.id} className="inline-flex items-center gap-2 text-sm text-gray-800">
                          <input
                            type="checkbox" id={`termin-gruppe-${g.id}`} data-kita="termin-gruppe"
                            className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                            checked={maske.unitIds.includes(g.id)}
                            onChange={e => feld('unitIds', e.target.checked
                              ? [...maske.unitIds, g.id] : maske.unitIds.filter(u => u !== g.id))}
                          />
                          {g.name}
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-1.5" data-kita="termin-fuer-wen">
                      {maske.unitIds.length === 0
                        ? 'Keine Gruppe angekreuzt: Der Termin gilt für das ganze Haus.'
                        : 'Der Termin gilt nur für die angekreuzten Gruppen.'}
                    </p>
                  </>
                )}
            </fieldset>

            {/*
              §353 Wen der Termin betrifft. Ein eigenes Feld und kein Haken an den Gruppen: Die Gruppen sagen, für
              wen der Termin GEDACHT ist; mit der Liste sagt die Leitung, wer TEILNIMMT. Die Liste selbst wird nicht
              hier angekreuzt — sie ist eine Angabe über Kinder und hat ihre eigene Tür.
            */}
            <div>
              <Select id="termin-teilnahme" label="Wer teilnimmt" value={maske.teilnahme}
                onChange={e => feld('teilnahme', e.target.value)}>
                {TEILNAHMEN.map(a => <option key={a} value={a}>{TEILNAHME_TEXT[a]}</option>)}
              </Select>
              {maske.teilnahme !== 'alle' && (
                <p className="text-xs text-gray-500 mt-1.5" data-kita="termin-teilnahme-hinweis">
                  Welche Kinder teilnehmen, kreuzen Sie nach dem Speichern in der Teilnehmerliste an. Eltern sehen
                  den Termin nur, wenn ihr Kind daraufsteht — und die Gruppe sieht an dem Tag, wen sie hinschickt.
                </p>
              )}
              {maske.teilnahme === 'alle' && maske.aufListe > 0 && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-1.5"
                  role="alert" data-kita="termin-liste-geht">
                  Beim Speichern wird die Teilnehmerliste gelöscht
                  ({maske.aufListe === 1 ? '1 Kind steht' : `${maske.aufListe} Kinder stehen`} darauf) — der Termin
                  betrifft dann wieder alle, für die er gilt.
                </p>
              )}
            </div>

            <label className="flex items-start gap-2 text-sm text-gray-800">
              <input
                type="checkbox" id="termin-fuer-eltern"
                className="h-4 w-4 mt-0.5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                checked={maske.fuerEltern} onChange={e => feld('fuerEltern', e.target.checked)}
              />
              <span>
                <span className="font-semibold text-navy">Eltern sehen diesen Termin</span>
                <span className="block text-xs text-gray-500">Ohne den Haken steht er nur im Team — für die Dienstbesprechung, den Teamtag.</span>
              </span>
            </label>

            {postMoeglich(maske) && (
              <ElternpostHaken id="termin-benachrichtigen" checked={maske.benachrichtigen}
                // Nicht über `feld`: Der Haken ändert nichts am Text, dem eine Rückfrage gilt.
                onChange={an => setMaske(m => (m ? { ...m, benachrichtigen: an } : m))}>
                Jedes Eltern-Konto, das der Termin betrifft, bekommt eine Nachricht mit Titel, Tag, Uhrzeit und Ort
                — ohne die Beschreibung.
              </ElternpostHaken>
            )}
            {!maske.id && maske.fuerEltern && maske.teilnahme !== 'alle' && (
              <p className="text-xs text-gray-500" data-kita="termin-post-hinweis">
                Eine E-Mail an die Eltern gibt es bei diesem Termin in der Teilnehmerliste — für die Kinder, die
                dort eingetragen werden.
              </p>
            )}

            {maskenfehler && <p className="text-sm text-red-700" role="alert" data-kita="termin-fehler">{maskenfehler}</p>}
            {rueckfrage && (
              <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2"
                role="alert" data-kita="termin-rueckfrage">
                <p>{rueckfrage}</p>
                <Button type="button" size="sm" variant="secondary" disabled={sendet}
                  data-kita="termin-trotzdem" onClick={() => void speichern(true)}>
                  Trotzdem speichern
                </Button>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setMaske(null)}>Abbrechen</Button>
              <Button type="submit" loading={sendet} data-kita="termin-speichern">
                {maske.id ? 'Änderung speichern' : 'Termin anlegen'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!loeschen} onClose={() => setLoeschen(null)} onConfirm={() => void entfernen()}
        title="Termin löschen?"
        message={loeschen
          ? (loeschen.wiederholung !== 'keine'
            ? `„${loeschen.titel}" ist eine Serie — gelöscht werden ALLE ihre Tage, auch die vergangenen. Soll nur ein Tag ausfallen, geht das in der Liste.`
            : `„${loeschen.titel}" verschwindet aus der Liste — auch bei den Eltern.`)
            // §353 Mit dem Termin geht seine Liste — das soll vor dem Ja gelesen sein.
            + ((loeschen.teilnehmer ?? 0) > 0 ? ' Mit dem Termin wird auch seine Teilnehmerliste gelöscht.' : '')
          : ''}
      />

      <Teilnehmerliste
        terminId={liste} onSchliessen={() => setListe(null)}
        onGespeichert={() => { setListe(null); void laden(zeitraum) }}
      />
    </div>
  )
}
