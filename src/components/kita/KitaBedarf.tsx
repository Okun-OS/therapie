'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { Loader2, ChevronLeft, ChevronRight, ChevronDown, Check, AlertTriangle, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import type { Besetzungsregel, Abschnitt, Luecke } from '@/lib/kita/bedarf'
import { Gescheitert } from './Gescheitert'
import { regelInWorten } from './KitaBesetzung'

/**
 * §322 Der Personalbedarf einer Woche — erwartet, gebraucht, eingeteilt.
 *
 * WAS DIE SEITE BEANTWORTET
 * „Reicht mein Dienstplan für die Kinder, die kommen?" — je Tag und Gruppe,
 * und wo er nicht reicht, zu welcher Uhrzeit. Drei Zahlen nebeneinander:
 * wie viele Kinder erwartet werden, wie viele Fachkräfte das nach der Regel
 * des Hauses braucht, wie viele im Dienstplan für die Gruppe stehen.
 *
 * WAS SIE NICHT ZEIGT
 * Kein Kind. Und nichts, was war: Gerechnet ist, was VEREINBART ist —
 * Verträge, Betreuungszeiten, Abmeldungen. Wer da war, steht in den
 * Nachweisen.
 *
 * EIN TAG, EINE KARTE
 * Keine Tabelle „Gruppen × Tage": Die passt auf kein Telefon, und am
 * Schreibtisch liest man sie auch nur Tag für Tag. Jede Karte ist für sich
 * verständlich und hat vier schmale Spalten.
 *
 * WAS DASTEHT, GEHÖRT ZUR AUSWAHL (wie in den Nachweisen, §318)
 * Solange ein anderes Haus oder eine andere Woche lädt, stehen NICHT die
 * Zahlen von vorher unter der neuen Auswahl; scheitert das Laden, steht der
 * Grund da, mit einem zweiten Versuch.
 */

interface Gruppentag {
  unitId: string; unterwegs: boolean
  erwartet: number; abgemeldet: number; ohneZeit: number; ohneGeburtsdatum: number
  spitze: number; bedarf: number; von: string | null; bis: string | null; verlauf: Abschnitt[]
  eingeteilt: number; fehlt: number; luecken: Luecke[]
}
interface Tag {
  datum: string; wochentag: number; ohneGruppe: number
  /** Feiertag oder Schließzeit des Hauses — der Name; sonst `null`. */
  geschlossen: string | null
  /** Gibt es für den Tag überhaupt schon einen Dienstplan? */
  geplant: boolean
  gruppen: Gruppentag[]
  haus: { erwartet: number; bedarf: number; eingeteilt: number; fehlt: number }
}
interface Antwort {
  heute: string; von: string; bis: string
  standorte: { id: string; name: string }[]; locationId: string
  regel: Besetzungsregel | null; darfEinstellen: boolean
  gruppen: { id: string; name: string }[]
  tage: Tag[]
}

const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const kurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/**
 * Wie es um eine Gruppe an einem Tag steht — in einem Wort, das auch eine
 * Prüfung lesen kann.
 *
 * „ungeplant" ist nicht „fehlt". Die erste Fassung kannte den Unterschied
 * nicht: Für jede Woche, die noch niemand geplant hatte, stand in jeder Zeile
 * rot „fehlt 2" und darunter jede Stunde des Tages als Lücke. Das stimmte —
 * und es war eine Seite, die beim dritten Mal niemand mehr liest. Aufgefallen
 * auf dem Bildschirmfoto, nicht in der Prüfung: Die war grün.
 */
type Zustand = 'unterwegs' | 'niemand' | 'ungeplant' | 'fehlt' | 'zeitweise' | 'gut'
function zustandVon(g: Gruppentag, geplant: boolean): Zustand {
  if (g.unterwegs) return 'unterwegs'
  if (g.erwartet === 0) return 'niemand'
  if (!geplant) return 'ungeplant'
  if (g.fehlt > 0) return 'fehlt'
  if (g.luecken.length > 0) return 'zeitweise'
  return 'gut'
}

export function KitaBedarf({ onEinstellen }: { onEinstellen: () => void }) {
  /** Was GEWÄHLT ist — `null`: das erste Haus, die laufende Woche. Getrennt von dem, was geladen ist (`d`). */
  const [wahl, setWahl] = useState<{ ort: string | null; von: string | null }>({ ort: null, von: null })
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  /** Die aufgeklappte Zeile: `<Tag>|<Gruppe>`. */
  const [offen, setOffen] = useState<string | null>(null)

  // Die jeweils LETZTE Anfrage zählt (§318).
  const laufend = useRef(0)
  useEffect(() => {
    const nummer = ++laufend.current
    setFehler('')
    const p = new URLSearchParams()
    if (wahl.ort) p.set('locationId', wahl.ort)
    if (wahl.von) p.set('von', wahl.von)
    fetch(`/api/kita/bedarf?${p}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (!r.ok) { setFehler(fehlertext(r.body, 'Der Personalbedarf konnte nicht geladen werden.')); return }
        setD(r.body as Antwort)
      })
  }, [wahl])

  const nochmal = () => setWahl(w => ({ ...w }))
  /*
   * Blättern geht von der GEWÄHLTEN Woche aus, nicht von der geladenen.
   *
   * Zuerst stand in den Pfeilen `d.von ± 7`. Wer zweimal schnell „weiter"
   * drückte, kam nur EINE Woche weiter — der zweite Klick rechnete von
   * derselben geladenen Woche aus wie der erste. Und „weiter, zurück" endete
   * eine Woche VOR dem Ausgang. Gefunden hat es die Browser-Prüfung, die
   * eigentlich nur die Reihenfolge der Antworten prüfen sollte.
   */
  const blaettern = (tage: number) => setWahl(w => {
    const basis = w.von ?? d?.von
    return basis ? { ...w, von: tagPlus(basis, tage) } : w
  })

  if (!d) {
    if (fehler) return <Gescheitert name="bedarf" text={fehler} nochmal={nochmal} />
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="bedarf-leer">
        <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>
      </div>
    )
  }

  const passt = (wahl.ort === null || wahl.ort === d.locationId) && (wahl.von === null || wahl.von === d.von)
  const name = new Map(d.gruppen.map(g => [g.id, g.name]))
  // Ein Wochenendtag, an dem niemand erwartet wird, braucht keine Karte.
  const tage = d.tage.filter(t => t.wochentag <= 5 || t.haus.erwartet > 0)
  const hoechstens = (wert: (t: Tag) => number) => d.tage.reduce((m, t) => Math.max(m, wert(t)), 0)
  const ohneZeit = hoechstens(t => t.gruppen.reduce((s, g) => s + g.ohneZeit, 0))
  const ohneGeburtsdatum = hoechstens(t => t.gruppen.reduce((s, g) => s + g.ohneGeburtsdatum, 0))
  const ohneGruppe = hoechstens(t => t.ohneGruppe)
  const AUSWAHL = 'h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white'
  const PFEIL = 'h-11 w-11 inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white text-navy hover:bg-gray-50'

  return (
    <div className="space-y-5" data-kita="bedarf" data-haus={d.locationId} data-von={d.von}>
      {/* ── Haus und Woche ── */}
      <div className="flex flex-wrap gap-3 items-end">
        {d.standorte.length > 1 && (
          <label className="block text-sm font-semibold text-navy">Haus
            <select value={wahl.ort ?? d.locationId} name="bedarf-haus" className={`mt-1.5 block ${AUSWAHL}`}
              onChange={e => setWahl(w => ({ ...w, ort: e.target.value }))}>
              {d.standorte.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
        <div className="flex items-center gap-2">
          <button type="button" className={PFEIL} aria-label="Eine Woche zurück" data-kita="bedarf-zurueck"
            onClick={() => blaettern(-7)}>
            <ChevronLeft size={18} />
          </button>
          <p className="text-sm font-semibold text-navy tabular-nums min-w-[9.5rem] text-center" data-kita="bedarf-woche">
            {kurz(d.von)} – {kurz(d.bis)}{d.bis.slice(0, 4)}
          </p>
          <button type="button" className={PFEIL} aria-label="Eine Woche weiter" data-kita="bedarf-weiter"
            onClick={() => blaettern(7)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {fehler ? <Gescheitert name="bedarf" text={fehler} nochmal={nochmal} /> : !passt ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="bedarf-laedt">
          <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>
        </div>
      ) : !d.regel ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3" data-kita="bedarf-ohne-regel">
          <div className="flex items-start gap-3">
            <UsersRound size={20} className="text-teal-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-navy">Noch keine Besetzungsregel</h2>
              <p className="text-sm text-gray-600 mt-1">
                Damit das Programm rechnen kann, was eine Gruppe braucht, muss feststehen, wie viele
                Kinder auf eine Fachkraft im Raum kommen. Das legt der Träger für jedes Haus fest —
                das Programm bringt dafür keine Zahlen mit.
              </p>
            </div>
          </div>
          {d.darfEinstellen ? (
            <Button onClick={onEinstellen} data-kita="bedarf-einstellen">Zur Einstellung</Button>
          ) : (
            <p className="text-xs text-gray-500">Die Regel stellt die Träger-Ebene unter &bdquo;Einstellungen&ldquo; ein.</p>
          )}
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-2" data-kita="bedarf-regel">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Gerechnet wird mit</p>
            <ul className="text-sm text-navy space-y-0.5">
              {regelInWorten(d.regel).map(zeile => <li key={zeile}>{zeile}</li>)}
            </ul>
            {(ohneZeit > 0 || ohneGeburtsdatum > 0 || ohneGruppe > 0) && (
              <ul className="text-xs text-amber-800 space-y-1 pt-1" data-kita="bedarf-hinweise">
                {ohneZeit > 0 && (
                  <li>{ohneZeit === 1 ? 'Für ein Kind ist' : `Für ${ohneZeit} Kinder ist`} keine Betreuungszeit eingetragen — es zählt den ganzen Tag.</li>
                )}
                {ohneGeburtsdatum > 0 && (
                  <li>{ohneGeburtsdatum === 1 ? 'Ein Kind hat' : `${ohneGeburtsdatum} Kinder haben`} kein Geburtsdatum — es zählt nach der strengsten Stufe.</li>
                )}
                {ohneGruppe > 0 && (
                  <li>{ohneGruppe === 1 ? 'Ein Kind steht' : `${ohneGruppe} Kinder stehen`} in keiner Gruppe und deshalb in keinem Bedarf.</li>
                )}
              </ul>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {tage.map(t => (
              <div key={t.datum} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2" data-tag={t.datum}>
                <div className="flex items-baseline gap-2">
                  <h3 className="font-bold text-navy">{WOCHENTAGE[t.wochentag - 1]}</h3>
                  <span className="text-sm text-gray-500 tabular-nums">{kurz(t.datum)}</span>
                  {t.datum === d.heute && (
                    <span className="text-xs font-semibold text-teal-800 bg-teal-50 rounded-full px-2 py-0.5">heute</span>
                  )}
                </div>
                {!t.geschlossen && !t.geplant && t.haus.erwartet > 0 && (
                  <p className="text-xs text-gray-500" data-kita="bedarf-ungeplant">
                    Für diesen Tag steht noch kein Dienstplan — hier steht, was er brauchen wird.
                  </p>
                )}
                {t.geschlossen ? (
                  <p className="text-sm text-gray-600" data-kita="bedarf-geschlossen">{t.geschlossen} — es wird niemand erwartet.</p>
                ) : (
                  <table className="w-full text-sm tabular-nums">
                    <thead>
                      <tr className="text-xs text-gray-500 text-right">
                        <th className="text-left font-semibold py-1.5">Gruppe</th>
                        <th className="font-semibold py-1.5 px-1.5">Kinder</th>
                        <th className="font-semibold py-1.5 px-1.5">Bedarf</th>
                        <th className="font-semibold py-1.5 px-1.5">Plan</th>
                        <th className="font-semibold py-1.5 pl-1.5 w-[5.5rem]"><span className="sr-only">Zustand</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.gruppen.map(g => {
                        const z = zustandVon(g, t.geplant)
                        const kennung = `${t.datum}|${g.unitId}`
                        const auf = offen === kennung
                        return (
                          <Fragment key={g.unitId}>
                            <tr className="border-t border-gray-100 text-right" data-gruppe={g.unitId} data-zustand={z}>
                              <td className="text-left py-2 pr-1.5">
                                <button type="button" aria-expanded={auf} data-kita="bedarf-aufklappen"
                                  className="inline-flex items-center gap-1 text-navy text-left"
                                  onClick={() => setOffen(auf ? null : kennung)}>
                                  <ChevronDown size={14} className={`shrink-0 text-gray-400 transition-transform ${auf ? 'rotate-180' : ''}`} />
                                  <span>{name.get(g.unitId) ?? 'Gruppe'}</span>
                                </button>
                              </td>
                              <td className="py-2 px-1.5" data-feld="kinder">{g.erwartet}</td>
                              <td className="py-2 px-1.5" data-feld="bedarf">{g.bedarf}</td>
                              <td className="py-2 px-1.5" data-feld="plan">{t.geplant ? g.eingeteilt : '—'}</td>
                              <td className="py-2 pl-1.5 text-xs whitespace-nowrap" data-feld="zustand">
                                {z === 'gut' && <span className="inline-flex items-center gap-1 text-teal-800"><Check size={14} /> reicht</span>}
                                {z === 'fehlt' && <span className="font-semibold text-red-700">fehlt {g.fehlt}</span>}
                                {z === 'zeitweise' && <span className="font-semibold text-amber-800">zeitweise</span>}
                                {z === 'unterwegs' && <span className="text-gray-500">unterwegs</span>}
                                {z === 'niemand' && <span className="text-gray-500">—</span>}
                              </td>
                            </tr>
                            {/* WANN jemand fehlt, steht nur da, wo es etwas sagt: wenn
                                jemand eingeteilt ist. Steht niemand da, ist der ganze
                                Tag die Lücke — ein Satz, keine Liste von Uhrzeiten. */}
                            {(z === 'fehlt' || z === 'zeitweise') && (g.eingeteilt === 0 ? (
                              <tr data-luecken={g.unitId}>
                                <td colSpan={5} className="pb-2 pl-5 text-xs text-amber-800">
                                  <span className="inline-flex items-start gap-1.5">
                                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                                    <span>Für diese Gruppe ist an dem Tag niemand eingeteilt.</span>
                                  </span>
                                </td>
                              </tr>
                            ) : g.luecken.length > 0 && (
                              <tr data-luecken={g.unitId}>
                                <td colSpan={5} className="pb-2 pl-5 text-xs text-amber-800">
                                  <span className="inline-flex items-start gap-1.5">
                                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                                    <span>
                                      {g.luecken.slice(0, 3).map(l => `${l.von}–${l.bis}: ${l.bedarf} gebraucht, ${l.eingeteilt} eingeteilt`).join(' · ')}
                                      {g.luecken.length > 3 ? ` · und ${g.luecken.length - 3} weitere` : ''}
                                    </span>
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {auf && (
                              <tr data-verlauf={g.unitId}>
                                <td colSpan={5} className="pb-3 pl-5 text-xs text-gray-600 space-y-0.5">
                                  {g.verlauf.length === 0 ? (
                                    <p>{g.erwartet === 0 ? 'An diesem Tag wird in der Gruppe niemand erwartet.' : 'Für diese Kinder ist keine Betreuungszeit eingetragen — sie zählen den ganzen Tag.'}</p>
                                  ) : g.verlauf.map(a => (
                                    <p key={a.von}>{a.von}–{a.bis}: {a.kinder} {a.kinder === 1 ? 'Kind' : 'Kinder'}, {a.bedarf} {a.bedarf === 1 ? 'Fachkraft' : 'Fachkräfte'}</p>
                                  ))}
                                  {g.abgemeldet > 0 && <p>{g.abgemeldet === 1 ? 'Ein Kind ist' : `${g.abgemeldet} Kinder sind`} abgemeldet und zählt nicht.</p>}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-200 text-right font-semibold text-navy" data-kita="bedarf-haus-zeile">
                        <td className="text-left py-2 pr-1.5">Haus</td>
                        <td className="py-2 px-1.5" data-feld="kinder">{t.haus.erwartet}</td>
                        <td className="py-2 px-1.5" data-feld="bedarf">{t.haus.bedarf}</td>
                        <td className="py-2 px-1.5" data-feld="plan">{t.geplant ? t.haus.eingeteilt : '—'}</td>
                        <td className="py-2 pl-1.5 text-xs whitespace-nowrap" data-feld="zustand">
                          {t.geplant && t.haus.fehlt > 0 ? <span className="text-red-700">fehlt {t.haus.fehlt}</span> : null}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-500" data-kita="bedarf-erklaerung">
            Kinder: wie viele an dem Tag erwartet werden — aus Verträgen, Betreuungszeiten und Abmeldungen.
            Bedarf: wie viele Fachkräfte zur stärksten Zeit im Raum sein müssen. Plan: wie viele im Dienstplan
            an dem Tag für die Gruppe eingeteilt sind. Gezählt werden die Eingeteilten, nicht ihre Ausbildung.
          </p>
        </>
      )}
    </div>
  )
}
