'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ListPlus, Loader2, Plus, Pencil, Trash2, Users, ShieldAlert, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { Gescheitert } from './Gescheitert'

/**
 * §328 Die freien Felder der Kinderakte — anlegen, ändern, streichen.
 *
 * FÜR ALLE HÄUSER, UND NUR DIE TRÄGER-EBENE
 * Mit jedem Feld entscheidet jemand, welche Angaben über Kinder die
 * Einrichtung führt und wer sie sieht. Das ist keine Einstellung eines
 * Hauses. Die Leitung eines Hauses sieht hier die Liste — sie füllt die
 * Felder in der Akte.
 *
 * ZWEI FRAGEN ZU JEDEM FELD
 * Wer es sieht, und ob es eine besondere Angabe ist. Die zweite stellt das
 * Formular nicht versteckt hinter einem Haken, sondern mit dem Satz, was
 * daraus folgt: Zu jedem Eintrag gehört dann der Tag der Einwilligung — oder
 * am Feld steht die Vorschrift.
 */

type Feldart = 'text' | 'ja_nein' | 'datum' | 'auswahl'
interface Feld {
  id: string; name: string; art: Feldart; auswahl: string[]
  sichtbarFuer: 'leitung' | 'gruppe'; besonders: boolean
  grundlage: 'einwilligung' | 'gesetz' | null; vorschrift: string | null
  eintraege: number
}
interface Antwort { felder: Feld[]; darfAendern: boolean; hoechstens: number }

const ARTEN: Record<Feldart, string> = { text: 'Text', ja_nein: 'Ja oder Nein', datum: 'Datum', auswahl: 'Auswahl' }
const kinder = (n: number) => (n === 1 ? 'bei einem Kind' : `bei ${n} Kindern`)
const FELD_WEG = 'Dieses Feld gibt es nicht mehr — jemand hat es inzwischen gestrichen. Die Liste ist neu geladen.'

interface Formular {
  /** `null`: ein neues Feld. */
  id: string | null
  name: string; art: Feldart; auswahl: string
  sichtbarFuer: 'leitung' | 'gruppe'; besonders: boolean
  grundlage: 'einwilligung' | 'gesetz'; vorschrift: string
  /** Gibt es zu dem Feld schon Einträge? Dann stehen Art und Grundlage fest. */
  eintraege: number
}
const LEER: Formular = {
  id: null, name: '', art: 'text', auswahl: '', sichtbarFuer: 'leitung', besonders: false,
  grundlage: 'einwilligung', vorschrift: '', eintraege: 0,
}

export function KitaAktenfelder() {
  const { showToast } = useToast()
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [f, setF] = useState<Formular | null>(null)
  const [meldung, setMeldung] = useState('')
  /** Die Rückfrage des Servers: Das Feld klingt nach einer besonderen Angabe. */
  const [rueckfrage, setRueckfrage] = useState('')
  const [arbeitet, setArbeitet] = useState(false)
  /** Das Feld, das gerade gestrichen werden soll — mit dem Satz des Servers, wenn es Einträge hat. */
  const [streichen, setStreichen] = useState<{ id: string; frage: string } | null>(null)

  /*
   * Die jeweils LETZTE Anfrage zählt (§318). Zuerst setzte jede Antwort die Liste, wann immer sie eintraf: Wer
   * ein Feld anlegte und gleich darauf ein anderes strich, schickte zwei Abfragen hinterher — und kam die
   * Antwort der ersten zuletzt, stand das gestrichene Feld wieder da. Dieselbe Sorte Fehler, die ich in diesem
   * Schritt in der Kinderliste gefunden und behoben hatte; hier hatte ich sie neu gebaut. Aufgefallen, weil eine
   * verspätete Antwort eine Prüfung überholte.
   */
  const laufend = useRef(0)
  const laden = useCallback(async () => {
    const nummer = ++laufend.current
    setFehler('')
    const r = await fetch('/api/kita/aktenfelder')
      .then(async x => ({ ok: x.ok, body: await x.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }))
    if (nummer !== laufend.current) return   // eine neuere Abfrage ist schon unterwegs
    if (r.ok) setD(r.body as Antwort)
    else setFehler(fehlertext(r.body, 'Die Felder konnten nicht geladen werden.'))
  }, [])
  useEffect(() => { void laden() }, [laden])

  const senden = async (pfad: string, methode: 'POST' | 'PATCH' | 'DELETE', daten: Record<string, unknown>) => {
    setArbeitet(true)
    try {
      const r = await fetch(pfad, { method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) })
      return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      return { ok: false, status: 0, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }
    } finally {
      setArbeitet(false)
    }
  }

  const oeffnen = (feld: Feld | null) => {
    setMeldung(''); setRueckfrage(''); setStreichen(null)
    setF(feld ? {
      id: feld.id, name: feld.name, art: feld.art, auswahl: feld.auswahl.join('\n'), sichtbarFuer: feld.sichtbarFuer,
      besonders: feld.besonders, grundlage: feld.grundlage ?? 'einwilligung', vorschrift: feld.vorschrift ?? '', eintraege: feld.eintraege,
    } : LEER)
  }

  const speichern = async (trotzdem: boolean) => {
    if (!f) return
    setMeldung('')
    const daten = {
      name: f.name, art: f.art, sichtbarFuer: f.sichtbarFuer, besonders: f.besonders,
      ...(f.art === 'auswahl' ? { auswahl: f.auswahl.split('\n') } : {}),
      ...(f.besonders ? { grundlage: f.grundlage, ...(f.grundlage === 'gesetz' ? { vorschrift: f.vorschrift } : {}) } : {}),
      ...(trotzdem ? { trotzdem: true } : {}),
    }
    const r = f.id ? await senden(`/api/kita/aktenfelder/${f.id}`, 'PATCH', daten) : await senden('/api/kita/aktenfelder', 'POST', daten)
    // Das Feld gibt es nicht mehr (ein anderer hat es eben gestrichen): Liste neu laden, statt vor einem Formular zu stehen, das nie speichert.
    if (r.status === 404) { setF(null); setRueckfrage(''); showToast(FELD_WEG, 'error'); await laden(); return }
    if (!r.ok) {
      if (r.body.grund === 'besonders_fragen') setRueckfrage(fehlertext(r.body, 'Ist das eine besonders geschützte Angabe?'))
      else { setRueckfrage(''); setMeldung(fehlertext(r.body, 'Das Feld konnte nicht gespeichert werden.')) }
      return
    }
    showToast(f.id ? 'Feld geändert' : 'Feld angelegt', 'success')
    setF(null); setRueckfrage('')
    await laden()
  }

  const streicheFeld = async (feld: Feld, bestaetigt: boolean) => {
    setMeldung('')
    const r = await senden(`/api/kita/aktenfelder/${feld.id}`, 'DELETE', bestaetigt ? { bestaetigt: true } : {})
    if (r.status === 404) { setStreichen(null); showToast(FELD_WEG, 'error'); await laden(); return }
    if (!r.ok) {
      if (r.body.grund === 'hat_eintraege') setStreichen({ id: feld.id, frage: fehlertext(r.body, 'Zu diesem Feld gibt es Einträge.') })
      else showToast(fehlertext(r.body, 'Das Feld konnte nicht gestrichen werden.'), 'error')
      return
    }
    showToast('Feld gestrichen', 'success')
    setStreichen(null)
    await laden()
  }

  if (fehler) return <Gescheitert text={fehler} nochmal={() => void laden()} name="aktenfelder" />

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="aktenfelder">
      <div className="flex items-start gap-3">
        <ListPlus size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Eigene Felder in der Kinderakte</h2>
          <p className="text-sm text-gray-600 mt-1">
            Angaben, die Ihre Einrichtung zu jedem Kind führt und die das Programm nicht vorsieht — eine
            Schwimmerlaubnis, die Krankenkasse, ob Fotos erlaubt sind. Die Felder gelten für alle Häuser; die
            Leitung füllt sie in der Akte des Kindes. Mit dem Ende der Betreuung werden die Einträge gelöscht.
          </p>
        </div>
      </div>

      {!d ? (
        <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</p>
      ) : (
        <>
          {d.felder.length === 0 ? (
            <p className="text-sm text-gray-500" data-kita="felder-leer">
              Noch kein eigenes Feld angelegt.{!d.darfAendern && ' Die Felder legt die Träger-Ebene an.'}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 border-y border-gray-100" data-kita="felderliste">
              {d.felder.map(feld => (
                <li key={feld.id} className="py-3 space-y-2" data-feld={feld.id}>
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
                    <div className="min-w-0 flex-1 basis-[220px]">
                      <p className="font-semibold text-navy" data-kita="feld-name">{feld.name}</p>
                      <p className="text-xs text-gray-500" data-kita="feld-beschreibung">
                        {ARTEN[feld.art]}{feld.art === 'auswahl' && `: ${feld.auswahl.join(' · ')}`}
                        {' — '}
                        {feld.eintraege === 0 ? 'noch bei keinem Kind eingetragen' : `${kinder(feld.eintraege)} eingetragen`}
                      </p>
                      <p className="flex flex-wrap gap-1.5 mt-1.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold ${feld.sichtbarFuer === 'gruppe' ? 'bg-teal-50 text-teal-800' : 'bg-gray-100 text-gray-600'}`}
                          data-kita="feld-sichtbar">
                          {feld.sichtbarFuer === 'gruppe' ? <><Users size={11} /> sieht auch die Gruppe im Dienst</> : 'sieht nur die Leitung'}
                        </span>
                        {feld.besonders && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-900" data-kita="feld-besonders">
                            <ShieldAlert size={11} /> besonders geschützt — beruht auf {feld.grundlage === 'gesetz' ? feld.vorschrift : 'der Einwilligung der Sorgeberechtigten'}
                          </span>
                        )}
                      </p>
                    </div>
                    {d.darfAendern && (
                      <div className="flex gap-1.5 shrink-0">
                        <button type="button" onClick={() => oeffnen(feld)} data-kita="feld-aendern"
                          className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-navy flex items-center gap-1.5">
                          <Pencil size={13} /> Ändern
                        </button>
                        <button type="button" disabled={arbeitet} onClick={() => void streicheFeld(feld, false)} data-kita="feld-streichen"
                          className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                          <Trash2 size={13} /> Streichen
                        </button>
                      </div>
                    )}
                  </div>
                  {streichen?.id === feld.id && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 space-y-2" data-kita="feld-streichen-frage" role="alert">
                      <p className="text-sm text-red-900 flex items-start gap-2">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{streichen.frage}</span>
                      </p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" className="border border-gray-200 bg-white" onClick={() => setStreichen(null)}>Abbrechen</Button>
                        <Button size="sm" variant="ghost" className="border border-red-300 bg-white text-red-800" loading={arbeitet}
                          onClick={() => void streicheFeld(feld, true)} data-kita="feld-streichen-bestaetigen">
                          Feld mit allen Einträgen streichen
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {d.darfAendern && !f && (
            d.felder.length >= d.hoechstens ? (
              <p className="text-xs text-gray-500" data-kita="felder-voll">
                Mehr als {d.hoechstens} eigene Felder führt die Akte nicht — eine Akte, die niemand mehr ausfüllt, hilft keinem.
              </p>
            ) : (
              <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => oeffnen(null)} data-kita="feld-neu">
                <Plus size={15} /> Feld anlegen
              </Button>
            )
          )}

          {f && (
            <div className="rounded-xl border border-gray-200 p-4 space-y-4" data-kita="feld-formular">
              <p className="font-semibold text-navy text-sm">{f.id ? 'Feld ändern' : 'Neues Feld'}</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input label="Name des Feldes" name="feld-name" value={f.name} maxLength={60}
                  onChange={e => { setRueckfrage(''); setF(x => x && ({ ...x, name: e.target.value })) }}
                  placeholder="z. B. Schwimmerlaubnis" />
                <label className="block">
                  <span className="block text-sm font-semibold text-navy mb-1.5">Art der Angabe</span>
                  <select name="feld-art" value={f.art} disabled={f.eintraege > 0}
                    onChange={e => setF(x => x && ({ ...x, art: e.target.value as Feldart }))}
                    className="w-full h-[42px] px-3 rounded-xl border border-gray-200 text-sm text-navy bg-white disabled:opacity-60">
                    {(Object.keys(ARTEN) as Feldart[]).map(a => <option key={a} value={a}>{ARTEN[a]}</option>)}
                  </select>
                  {f.eintraege > 0 && (
                    <span className="block text-xs text-gray-500 mt-1" data-kita="feld-art-fest">
                      Steht fest: Zu dem Feld ist {kinder(f.eintraege)} etwas eingetragen.
                    </span>
                  )}
                </label>
              </div>
              {f.art === 'auswahl' && (
                <label className="block">
                  <span className="block text-sm font-semibold text-navy mb-1.5">Möglichkeiten — eine je Zeile</span>
                  <textarea name="feld-auswahl" value={f.auswahl} rows={4}
                    onChange={e => setF(x => x && ({ ...x, auswahl: e.target.value }))}
                    placeholder={'zu Fuß\nmit dem Bus'}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-navy focus:outline-none focus:border-brand" />
                </label>
              )}

              <fieldset className="space-y-1.5">
                <legend className="text-sm font-semibold text-navy mb-1">Wer sieht das Feld?</legend>
                <label className="flex items-start gap-2 text-sm text-navy">
                  <input type="radio" name="feld-sichtbar" value="leitung" checked={f.sichtbarFuer === 'leitung'} className="mt-1"
                    onChange={() => setF(x => x && ({ ...x, sichtbarFuer: 'leitung' }))} />
                  <span>Nur die Leitung <span className="text-gray-500">— in der Akte des Kindes</span></span>
                </label>
                <label className="flex items-start gap-2 text-sm text-navy">
                  <input type="radio" name="feld-sichtbar" value="gruppe" checked={f.sichtbarFuer === 'gruppe'} className="mt-1"
                    onChange={() => setF(x => x && ({ ...x, sichtbarFuer: 'gruppe' }))} />
                  <span>Auch die Gruppe im Dienst <span className="text-gray-500">— die Fachkraft sieht es beim Kind, zusammen mit den Kontakten; der Abruf wird festgehalten</span></span>
                </label>
                {f.id && f.eintraege > 0 && (
                  <span className="block text-xs text-gray-500" data-kita="feld-sichtbar-hinweis">
                    Das gilt sofort auch für die Einträge, die es schon gibt ({kinder(f.eintraege)}).
                  </span>
                )}
              </fieldset>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2.5">
                <label className="flex items-start gap-2 text-sm text-navy">
                  <input type="checkbox" name="feld-besonders" checked={f.besonders} disabled={f.eintraege > 0} className="mt-1"
                    onChange={e => { setRueckfrage(''); setF(x => x && ({ ...x, besonders: e.target.checked })) }} />
                  <span>
                    <span className="font-semibold">Besonders geschützte Angabe</span>{' '}
                    <span className="text-gray-600">— Gesundheit (Allergien, Impfungen, Diagnosen), Religion oder Herkunft. Solche Angaben dürfen
                    nur mit einer eigenen Grundlage gespeichert werden (Art. 9 DSGVO).</span>
                  </span>
                </label>
                {f.besonders && (
                  <fieldset className="space-y-1.5 pl-6" disabled={f.eintraege > 0}>
                    <legend className="text-xs font-semibold text-navy mb-1">Worauf beruht sie?</legend>
                    <label className="flex items-start gap-2 text-sm text-navy">
                      <input type="radio" name="feld-grundlage" value="einwilligung" checked={f.grundlage === 'einwilligung'} className="mt-1"
                        onChange={() => setF(x => x && ({ ...x, grundlage: 'einwilligung' }))} />
                      <span>Auf der Einwilligung der Sorgeberechtigten <span className="text-gray-600">— zu jedem Eintrag gehört dann der Tag, an dem sie erteilt wurde; ohne ihn wird nichts gespeichert</span></span>
                    </label>
                    <label className="flex items-start gap-2 text-sm text-navy">
                      <input type="radio" name="feld-grundlage" value="gesetz" checked={f.grundlage === 'gesetz'} className="mt-1"
                        onChange={() => setF(x => x && ({ ...x, grundlage: 'gesetz' }))} />
                      <span>Auf einem Gesetz <span className="text-gray-600">— dann steht die Vorschrift am Feld</span></span>
                    </label>
                    {f.grundlage === 'gesetz' && (
                      <Input label="Vorschrift" name="feld-vorschrift" value={f.vorschrift} maxLength={200}
                        onChange={e => setF(x => x && ({ ...x, vorschrift: e.target.value }))}
                        placeholder="z. B. § 20 Abs. 9 IfSG" />
                    )}
                  </fieldset>
                )}
                {f.eintraege > 0 && (
                  <p className="text-xs text-gray-600" data-kita="feld-besonders-fest">
                    Steht fest, solange es Einträge gibt. Wer es anders braucht, legt ein neues Feld an und streicht dieses.
                  </p>
                )}
                <p className="text-xs text-gray-600">
                  Ob eine Angabe zulässig ist, kann das Programm nicht beurteilen — das entscheidet der Träger, am besten mit seinem
                  Datenschutzbeauftragten.
                </p>
              </div>

              {rueckfrage && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 space-y-2" data-kita="feld-rueckfrage" role="alert">
                  <p className="text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{rueckfrage}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" className="border border-amber-300 bg-white" data-kita="feld-doch-besonders"
                      onClick={() => { setRueckfrage(''); setF(x => x && ({ ...x, besonders: true })) }}>
                      Es ist eine — Grundlage angeben
                    </Button>
                    <Button size="sm" variant="ghost" className="border border-gray-200 bg-white" loading={arbeitet}
                      onClick={() => void speichern(true)} data-kita="feld-trotzdem">
                      Es ist keine — so speichern
                    </Button>
                  </div>
                </div>
              )}
              {meldung && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="feld-fehler" role="alert">{meldung}</p>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => { setF(null); setRueckfrage(''); setMeldung('') }} data-kita="feld-abbrechen">
                  Abbrechen
                </Button>
                {/*
                  Solange die Rückfrage dasteht, gibt es diesen Knopf nicht: Die Antwort SIND die beiden Knöpfe
                  darüber. Zuerst stand er daneben — drei Knöpfe, von denen einer dieselbe Frage noch einmal
                  stellte (gesehen auf dem Bildschirmfoto der Prüfung).
                */}
                {!rueckfrage && (
                  <Button size="sm" loading={arbeitet} onClick={() => void speichern(false)} data-kita="feld-speichern">
                    {f.id ? 'Änderung speichern' : 'Feld anlegen'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
