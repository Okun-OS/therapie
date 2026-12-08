'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, ShieldCheck, AlertTriangle } from 'lucide-react'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { monateZumRueckblick, type Besetzungsregel, type Luecke } from '@/lib/kita/bedarf'

/**
 * §324 Die Besetzung im Rückblick — ein Abschnitt der Nachweise.
 *
 * WAS ER BEANTWORTET
 * „An welchen Tagen waren so viele Fachkräfte da, wie die Kinder gebraucht
 * haben?" — je Gruppe für einen Monat, und für die Tage, an denen es nicht
 * reichte, mit der Uhrzeit.
 *
 * BEIDES IST, WAS WAR: die bestätigten Anwesenheiten der Kinder und die
 * Stempelzeiten der Kräfte. Nicht der Dienstplan — der sagt, wer kommen
 * sollte, und steht unter „Personalbedarf".
 *
 * KEIN NAME. Weder ein Kind noch eine Fachkraft: Zahlen je Gruppe und
 * Uhrzeit. Aus dieser Seite lässt sich nicht ablesen, wer wann gestempelt hat.
 *
 * OHNE STEMPELUHR KEIN URTEIL. Gibt es im Monat keine Zeitbuchung, steht bei
 * „eingehalten" ein Strich und der Satz, warum — nicht „0 von 20". Dasselbe
 * gilt für einen einzelnen Tag ohne jede Zeitbuchung im Haus und für einen,
 * an dem für kein Kind eine Gehzeit eingetragen ist: Er steht unter „offen"
 * und weder bei „eingehalten" noch bei „nicht".
 *
 * WAS FEHLT, STEHT DA. Tage einer gelöschten Gruppe und Tage jenseits der
 * Aufbewahrungsfrist lassen sich nicht mehr rechnen — sie werden gezählt und
 * genannt statt weggelassen.
 *
 * WAS FESTSTEHT, STEHT AUCH DA (§325). Der laufende und der vergangene Monat
 * werden gerechnet, alles davor ist festgeschrieben. Die Karte sagt bei jedem
 * Monat, welches von beiden gilt — und wenn ein festgeschriebener Monat mit
 * einer anderen Regel gerechnet wurde als der von heute.
 */

interface Tag {
  datum: string; unitId: string
  anwesend: number; spitze: number; bedarf: number
  kraefte: number; fehlt: number; luecken: Luecke[]
  ohneGehzeit: number; ohneGeburtsdatum: number; ohneAusstempeln: number
  eingehalten: boolean | null
  offenWeil: 'keine-zeitbuchung' | 'keine-gehzeit' | null
  fest: boolean
}
interface Antwort {
  monat: string; heute: string; von: string; bis: string | null
  locationId: string
  regel: Besetzungsregel | null
  gruppen: { id: string; name: string; aufgeloest: boolean }[]
  festBis: string | null
  mitAndererRegel: number
  mitStempeln: boolean
  ohneZuordnung: number
  ohneGruppe: number
  nurZahlen: number
  tage: Tag[]
  summe: { unitId: string; tage: number; eingehalten: number | null; nichtEingehalten: number | null; ohneUrteil: number }[]
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const tagKurz = (iso: string) => `${TAGE[new Date(`${iso}T00:00:00Z`).getUTCDay()]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
const HOECHSTENS = 12
/** „Einmal", „Zweimal" … — eine Ziffer mit Bindestrich („1-mal") liest sich in der kleinen Schrift wie ein Tippfehler. */
const MAL = ['', 'Einmal', 'Zweimal', 'Dreimal', 'Viermal', 'Fünfmal', 'Sechsmal', 'Siebenmal', 'Achtmal', 'Neunmal', 'Zehnmal', 'Elfmal', 'Zwölfmal']
const mal = (n: number) => MAL[n] ?? `${n}-mal`

export function KitaBesetzungsnachweis({ haus, jahr, heute }: { haus: string; jahr: number; heute: string }) {
  const monate = monateZumRueckblick(jahr, heute)
  /** Der gewählte Monat — `null`: der jüngste des Jahres. Gehört er nicht zum Jahr, gilt er nicht. */
  const [wahl, setWahl] = useState<string | null>(null)
  const monat = wahl && monate.includes(wahl) ? wahl : monate[0]
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [versuch, setVersuch] = useState(0)
  /**
   * Die Liste „Nicht eingehalten" zeigt zuerst zwölf Tage. Zuerst endete sie
   * dort mit „… und 7 weitere Tage" — und die sieben waren nirgends zu sehen.
   * Ein Nachweis, der seine eigenen Tage nicht herzeigt, ist keiner.
   */
  const [alle, setAlle] = useState(false)

  // Die jeweils LETZTE Anfrage zählt (§318).
  const laufend = useRef(0)
  useEffect(() => {
    if (!haus || !monat) return
    const nummer = ++laufend.current
    setFehler('')
    setAlle(false)
    fetch(`/api/kita/besetzungsnachweis?locationId=${encodeURIComponent(haus)}&monat=${monat}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (!r.ok) { setFehler(fehlertext(r.body, 'Der Rückblick konnte nicht geladen werden.')); return }
        setD(r.body as Antwort)
      })
  }, [haus, monat, versuch])

  // Gezeigt wird nur, was zur Auswahl gehört (§318).
  const passt = !!d && d.locationId === haus && d.monat === monat
  // Eine Gruppe, die es nicht mehr gibt, deren Tage aber feststehen, heißt wie damals — mit dem Zusatz.
  const name = new Map((d?.gruppen ?? []).map(g => [g.id, g.aufgeloest ? `${g.name} (aufgelöst)` : g.name]))
  /** Wie viele der gezeigten Tage feststehen: alle (ein festgeschriebener Monat), keiner — oder einzelne. */
  const fest = passt ? d.tage.filter(t => t.fest).length : 0
  const alleFest = passt && d.tage.length > 0 && fest === d.tage.length
  const nicht = passt ? d.tage.filter(t => t.eingehalten === false) : []
  const ohneGehzeit = passt ? d.tage.reduce((s, t) => s + t.ohneGehzeit, 0) : 0
  const ohneAusstempeln = passt ? d.tage.reduce((s, t) => s + t.ohneAusstempeln, 0) : 0
  /** Tage ohne Urteil in einem Monat, in dem es Zeitbuchungen GIBT — ganz ohne steht oben der eine Satz dazu. */
  const offen = passt && d.mitStempeln ? d.summe.reduce((s, g) => s + g.ohneUrteil, 0) : 0
  const offenStempel = passt && d.mitStempeln ? d.tage.filter(t => t.offenWeil === 'keine-zeitbuchung').length : 0
  const offenGehzeit = passt && d.mitStempeln ? d.tage.filter(t => t.offenWeil === 'keine-gehzeit').length : 0

  // Ein Jahr, das noch nicht begonnen hat, hat keinen Monat zum Zurückblicken.
  if (!monat) return null

  return (
    // `data-rueckblick-monat`, nicht `data-monat`: So heißen schon die Monatszeilen der Belegungstabelle
    // darüber — und wer dort „alle Monate" zählt, hätte diese Karte mitgezählt.
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="besetzungsnachweis" data-rueckblick-monat={passt ? d.monat : ''}>
      <div className="flex items-start gap-3">
        <ShieldCheck size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Besetzung im Rückblick</h2>
          <p className="text-sm text-gray-600 mt-1">
            An welchen Tagen so viele Fachkräfte da waren, wie die Kinder gebraucht haben — gerechnet aus
            den bestätigten Anwesenheiten und der Stempeluhr, bis gestern.
          </p>
        </div>
      </div>

      <label className="block text-sm font-semibold text-navy">Monat
        <select value={monat} name="rueckblick-monat"
          className="mt-1.5 block h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white"
          onChange={e => setWahl(e.target.value)}>
          {monate.map(m => <option key={m} value={m}>{MONATE[Number(m.slice(5)) - 1]} {m.slice(0, 4)}</option>)}
        </select>
      </label>

      {fehler ? (
        <p className="text-sm text-red-700" data-kita="rueckblick-fehler" role="alert">
          {fehler}{' '}
          <button type="button" className="font-semibold underline" data-kita="rueckblick-nochmal" onClick={() => setVersuch(n => n + 1)}>
            Noch einmal versuchen
          </button>
        </p>
      ) : !passt ? (
        <p className="text-sm text-gray-500" data-kita="rueckblick-laedt">
          <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird gerechnet …</span>
        </p>
      ) : !d.regel && d.tage.length === 0 ? (
        <p className="text-sm text-gray-600 rounded-xl bg-gray-50 border border-gray-200 px-4 py-3" data-kita="rueckblick-ohne-regel">
          Dafür braucht es die Besetzungsregel des Hauses — sie steht unter &bdquo;Einstellungen&ldquo; und wird von der
          Träger-Ebene eingestellt.
        </p>
      ) : d.bis === null ? (
        <p className="text-sm text-gray-600" data-kita="rueckblick-leer">In diesem Monat ist noch kein Tag abgeschlossen.</p>
      ) : d.tage.length === 0 ? (
        <p className="text-sm text-gray-600" data-kita="rueckblick-leer">
          {d.nurZahlen > 0
            ? 'Von den Anwesenheiten dieses Monats sind nach Ablauf der Aufbewahrungsfrist nur noch die Zahlen gespeichert — ein Rückblick auf die Besetzung ist für ihn nicht mehr möglich.'
            : d.ohneGruppe > 0
              ? 'In diesem Monat waren Kinder nur in Gruppen bestätigt, die es in diesem Haus nicht mehr gibt — die Besetzung lässt sich für sie nicht mehr zuordnen.'
              : 'In diesem Monat war an keinem Tag ein Kind als anwesend bestätigt.'}
        </p>
      ) : (
        <>
          {/* Ohne Regel wird nichts gerechnet — was feststeht, bleibt aber stehen (§325). */}
          {!d.regel && (
            <p className="text-sm text-gray-700 rounded-xl bg-gray-50 border border-gray-200 px-4 py-3" data-kita="rueckblick-regel-fehlt">
              Für dieses Haus ist keine Besetzungsregel eingestellt. Gezeigt wird, was festgeschrieben ist —
              gerechnet wird erst wieder mit einer Regel.
            </p>
          )}
          {!d.mitStempeln && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3" data-kita="rueckblick-ohne-stempel">
              An den Tagen, an denen Kinder da waren, gibt es in diesem Haus keine Zeitbuchungen. Ohne sie lässt
              sich nicht sagen, wer da war — unten steht deshalb nur, an wie vielen Tagen Kinder da waren.
            </p>
          )}
          {/* Über der Tabelle, nicht im Kleingedruckten darunter: Wer vierzehn rote Tage sieht, soll zuerst
              lesen, dass es an der Zuordnung liegen kann — und dass sich das beheben lässt. */}
          {d.ohneZuordnung > 0 && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3" data-kita="rueckblick-ohne-zuordnung">
              {d.ohneZuordnung === 1 ? 'Eine Zeitbuchung ließ' : `${d.ohneZuordnung} Zeitbuchungen ließen`} sich keiner Gruppe
              zuordnen: Wer gestempelt hat, stand an dem Tag in keinem Dienst mit Gruppe und hat keine Stammgruppe.{' '}
              {d.ohneZuordnung === 1 ? 'Sie zählt' : 'Sie zählen'} nirgends — &bdquo;niemand eingestempelt&ldquo; kann daran liegen.
              Die Stammgruppe wird unter &bdquo;Mitarbeiter&ldquo; eingetragen.
            </p>
          )}
          <table className="w-full text-sm tabular-nums" data-kita="rueckblick-tabelle">
            <thead>
              <tr className="text-xs text-gray-500 text-right">
                <th className="text-left font-semibold py-2">Gruppe</th>
                <th className="font-semibold py-2 px-1.5">Tage</th>
                <th className="font-semibold py-2 px-1.5">eingehalten</th>
                <th className="font-semibold py-2 px-1.5">nicht</th>
                {offen > 0 && <th className="font-semibold py-2 pl-1.5">offen</th>}
              </tr>
            </thead>
            <tbody>
              {d.summe.filter(s => s.tage > 0).map(s => (
                <tr key={s.unitId} className="border-t border-gray-100 text-right" data-gruppe={s.unitId}>
                  <td className="text-left py-2 pr-1.5 text-navy">{name.get(s.unitId) ?? 'Gruppe'}</td>
                  <td className="py-2 px-1.5" data-feld="tage">{s.tage}</td>
                  <td className="py-2 px-1.5" data-feld="eingehalten">{s.eingehalten ?? '—'}</td>
                  <td className={`py-2 px-1.5 ${s.nichtEingehalten ? 'font-semibold text-red-700' : ''}`} data-feld="nicht">{s.nichtEingehalten ?? '—'}</td>
                  {offen > 0 && <td className="py-2 pl-1.5 text-gray-500" data-feld="offen">{s.ohneUrteil}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          {nicht.length > 0 && (
            <div data-kita="rueckblick-luecken">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Nicht eingehalten</p>
              <ul className="divide-y divide-gray-100 text-sm">
                {(alle ? nicht : nicht.slice(0, HOECHSTENS)).map(t => (
                  <li key={`${t.datum}|${t.unitId}`} className="py-2 flex items-start gap-2" data-tag={t.datum} data-gruppe={t.unitId}>
                    <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                    {/* Am Telefon zwei Zeilen: Tag und Gruppe, darunter was fehlte. In einer Zeile brach
                        die Uhrzeit mitten im „08:00–15:00" um und die Zahl stand ohne ihr „gebraucht" da. */}
                    <span className="min-w-0">
                      <span className="block sm:inline">
                        <span className="font-semibold text-navy tabular-nums">{tagKurz(t.datum)}</span>{' '}
                        <span className="text-navy">{name.get(t.unitId) ?? 'Gruppe'}</span>
                      </span>
                      <span className="hidden sm:inline">{' — '}</span>
                      <span className="block sm:inline text-gray-700">
                        {t.kraefte === 0 ? (
                          `${t.bedarf} gebraucht, niemand eingestempelt`
                        ) : t.luecken.length > 0 ? (
                          <>
                            {t.luecken.slice(0, 3).map((l, i) => (
                              <span key={l.von}>
                                {i > 0 && ' · '}
                                <span className="whitespace-nowrap tabular-nums">{l.von}–{l.bis}:</span>{' '}
                                <span className="whitespace-nowrap">{l.bedarf} gebraucht,</span>{' '}
                                <span className="whitespace-nowrap">{l.eingeteilt === 0 ? 'niemand' : l.eingeteilt} da</span>
                              </span>
                            ))}
                            {t.luecken.length > 3 && ` · und ${t.luecken.length - 3} weitere`}
                          </>
                        ) : (
                          `${t.bedarf} gebraucht, ${t.kraefte} da`
                        )}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {nicht.length > HOECHSTENS && !alle && (
                <button type="button" className="mt-2 text-sm font-semibold text-teal-700 underline" data-kita="rueckblick-alle"
                  onClick={() => setAlle(true)}>
                  Alle {nicht.length} Tage zeigen
                </button>
              )}
            </div>
          )}

          <div className="text-xs text-gray-500 space-y-1" data-kita="rueckblick-hinweise">
            <p>
              Tage: an denen in der Gruppe ein Kind als anwesend bestätigt war. Eingehalten: zu keiner Zeit
              weniger Fachkräfte eingestempelt, als die Kinder nach der Besetzungsregel gebraucht haben.
            </p>
            {/* §325 Gerechnet oder festgeschrieben — bei jedem Monat steht, welches von beiden gilt. */}
            {!d.regel ? null : alleFest ? (
              <p data-kita="rueckblick-fest">
                Dieser Monat ist festgeschrieben: Seine Zahlen ändern sich nicht mehr — auch wenn später etwas
                berichtigt oder nach Ablauf seiner Frist gelöscht wird.
                {d.mitAndererRegel > 0 && ' Gerechnet ist mit der Besetzungsregel, die beim Festschreiben galt; heute gilt eine andere.'}
              </p>
            ) : (
              <p data-kita="rueckblick-gerechnet">
                Gerechnet mit der Regel von heute. Festgeschrieben wird ein Monat, sobald der Monat danach zu Ende
                ist — bis dahin ändern sich die Zahlen, wenn etwas berichtigt wird.
                {fest > 0 && ` ${fest === 1 ? 'Ein Tag steht' : `${fest} Tage stehen`} schon fest: festgeschrieben, bevor die Zeitbuchungen eines ausgeschiedenen Beschäftigten gesperrt wurden.`}
              </p>
            )}
            <p>
              Gezählt wird, wer eingestempelt war, nicht die Ausbildung — in der Gruppe, in der er an dem Tag im
              Dienstplan stand, sonst in seiner Stammgruppe. Pausen und ein Wechsel der Gruppe im Lauf des Tages sind
              nicht berücksichtigt.
            </p>
            {offen > 0 && (
              <p data-kita="rueckblick-offen">
                Offen: kein Urteil möglich.
                {offenStempel > 0 && ` ${mal(offenStempel)} gibt es an dem Tag im ganzen Haus keine Zeitbuchung — wer da war, lässt sich nicht sagen.`}
                {offenGehzeit > 0 && ` ${mal(offenGehzeit)} ist für kein Kind der Gruppe eine Gehzeit eingetragen — wann wie viele Kinder da waren, lässt sich nicht sagen.`}
              </p>
            )}
            {ohneGehzeit > 0 && (
              <p data-kita="rueckblick-ohne-gehzeit">
                {ohneGehzeit === 1 ? 'Ein Aufenthalt hat' : `${ohneGehzeit} Aufenthalte haben`} keine Gehzeit — gezählt bis zum
                spätesten Gehen der Gruppe an dem Tag.
              </p>
            )}
            {ohneAusstempeln > 0 && (
              <p data-kita="rueckblick-ohne-ausstempeln">
                {ohneAusstempeln === 1 ? 'Eine Zeitbuchung hat' : `${ohneAusstempeln} Zeitbuchungen haben`} kein Ausstempeln —
                gezählt bis zum geplanten Dienstende; ohne Dienst im Plan gar nicht.
              </p>
            )}
            {d.ohneGruppe > 0 && (
              <p data-kita="rueckblick-ohne-gruppe">
                {d.ohneGruppe === 1 ? 'Ein Tag gehört' : `${d.ohneGruppe} Tage gehören`} zu einer Gruppe, die es in diesem Haus
                nicht mehr gibt — die Besetzung lässt sich dafür nicht mehr zuordnen, {d.ohneGruppe === 1 ? 'er steht' : 'sie stehen'} hier nicht.
              </p>
            )}
            {d.nurZahlen > 0 && (
              <p data-kita="rueckblick-nur-zahlen">
                Von {d.nurZahlen === 1 ? 'einem Tag' : `${d.nurZahlen} Tagen`} ist nach Ablauf der Aufbewahrungsfrist nur die
                Zahl der Kinder geblieben — {d.nurZahlen === 1 ? 'er steht' : 'sie stehen'} hier nicht.
              </p>
            )}
            <p>Hier steht kein Kind und keine Fachkraft — nur Zahlen je Gruppe und Uhrzeit.</p>
          </div>
        </>
      )}
    </div>
  )
}
