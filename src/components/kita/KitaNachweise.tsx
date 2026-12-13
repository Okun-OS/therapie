'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, Loader2, Download, FileCheck2, Printer, AlertTriangle, BriefcaseMedical } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { Gescheitert } from './Gescheitert'
import { KitaBesetzungsnachweis } from './KitaBesetzungsnachweis'
import { buchjahre } from '@/lib/kita/vorfall'

/**
 * §317 Die Nachweise — Belegung des Jahres und die Jahresmeldung.
 *
 * ZWEI DINGE, DIE EIN TRÄGER VORLEGEN MUSS (§47 SGB VIII)
 *   Abs. 2  Aufzeichnungen „zur Belegung der Einrichtung", mindestens fünf
 *           Jahre aufzubewahren — oben: die Belegung des Jahres, als Tabelle
 *           und als Datei.
 *   Abs. 1  „Die Zahl der belegten Plätze ist jährlich einmal zu melden" —
 *           unten: die Zahl zu einem Stichtag, zum Festhalten und Ausdrucken.
 *
 * WAS HIER NICHT STEHT
 * Kein Kind, keine Uhrzeit. Diese Seite zeigt Summen — und sie sagt dazu,
 * was sie nicht ist: keine Abrechnung. Woran das Geld hängt, ist je Land
 * verschieden; in Berlin am registrierten Vertrag, nicht an der täglichen
 * Anwesenheit.
 */

interface Zeile {
  oeffnungstage: number; belegtMittel: number | null; anwesendMittel: number | null
  quote: number | null; stunden: number; ohneGehzeit: number; tageOhneBelegung: number
}
interface Auswertung {
  jahr: number; heute: string; bis: string; jahre: number[]
  standorte: { id: string; name: string }[]; locationId: string
  gruppen: { id: string; name: string }[]
  monate: { monat: string; haus: Zeile; gruppen: (Zeile & { unitId: string })[] }[]
  gesamt: { haus: Zeile; gruppen: (Zeile & { unitId: string })[] }
}
interface Meldung {
  heute: string
  vorschau: {
    stichtag: string; belegt: number
    nachGruppe: { gruppe: string; belegt: number }[]
    nachAlter: { gruppe: string; text: string; belegt: number }[]
  } | null
  schonFestgehalten?: string | null
  festgehalten: { id: string; stichtag: string; belegt: number; createdAt: string }[]
}

const HAUS = '__haus__'
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
  'September', 'Oktober', 'November', 'Dezember']
const MONATE_KURZ = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.']

/**
 * Eine Spaltenüberschrift mit zwei Fassungen: ausgeschrieben, wo Platz ist,
 * kurz am Telefon.
 *
 * Die erste Fassung ließ die Tabelle am Telefon seitlich schieben. Das
 * sprengte die Seite nicht — aber zu sehen waren Monat, Öffnungstage und
 * „Ø belegt"; die Spalte, um die es geht („Ø anwesend"), hing halb aus dem
 * Bild, und nichts verriet, dass es rechts weitergeht. Sechs kurze Spalten
 * passen auf jedes Telefon.
 */
function Kopf({ lang, kurz, links }: { lang: string; kurz: string; links?: boolean }) {
  return (
    <th className={`font-semibold py-2 px-1.5 sm:px-2 whitespace-nowrap ${links ? 'text-left pl-0' : ''}`}>
      <span className="hidden sm:inline">{lang}</span>
      <span className="sm:hidden" aria-hidden="true">{kurz}</span>
    </th>
  )
}
const zahl = (n: number | null, stellen = 1) =>
  n === null ? '—' : n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: stellen })
const prozent = (q: number | null) =>
  q === null ? '—' : `${(q * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`
const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

/** Der jüngste 1. März, der nicht in der Zukunft liegt — der Vorschlag für den Stichtag. */
function vorschlagStichtag(heute: string): string {
  const jahr = Number(heute.slice(0, 4))
  return `${jahr}-03-01` <= heute ? `${jahr}-03-01` : `${jahr - 1}-03-01`
}

async function lies(pfad: string) {
  try {
    const r = await fetch(pfad)
    return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, any> }
  }
}

export function KitaNachweise() {
  const { showToast } = useToast()
  /**
   * Was GEWÄHLT ist — `null` heißt: noch nichts, der Server nimmt sein
   * erstes Haus und das laufende Jahr. Getrennt von dem, was GELADEN ist
   * (`a`): Zwischen beidem liegt eine Anfrage.
   */
  const [wahl, setWahl] = useState<{ ort: string | null; jahr: number | null }>({ ort: null, jahr: null })
  const [reihe, setReihe] = useState(HAUS)
  const [a, setA] = useState<Auswertung | null>(null)
  const [fehler, setFehler] = useState('')
  const [stichtag, setStichtag] = useState('')
  /** Die Vorschau — mit dem Haus, für das sie gerechnet ist. Ihren Stichtag trägt sie selbst. */
  const [m, setM] = useState<(Meldung & { haus: string }) | null>(null)
  const [meldungFehler, setMeldungFehler] = useState('')
  const [haelt, setHaelt] = useState(false)
  /** Ein Festhalten, das der Server abgelehnt hat, weil er inzwischen anders zählt. */
  const [abgelehnt, setAbgelehnt] = useState<{ haus: string; stichtag: string; text: string } | null>(null)

  /*
   * Die jeweils LETZTE Anfrage zählt.
   *
   * Die erste Fassung lud bei jeder Änderung sofort und setzte danach, was
   * zurückkam. Wer schnell erst das Haus und dann das Jahr wechselte, schickte
   * die zweite Anfrage noch mit dem ALTEN Haus — und welche Antwort zuletzt
   * eintraf, entschied, was auf dem Bildschirm stand: das neue Haus im
   * falschen Jahr oder das alte im richtigen. Bei Zahlen, die jemand an eine
   * Behörde weitergibt, ist „das falsche Haus" kein Schönheitsfehler.
   * Aufgefallen in der Browser-Prüfung, am Telefon, wo sie nicht dazwischen
   * gewartet hat.
   */
  const laufendeAuswertung = useRef(0)
  useEffect(() => {
    const nummer = ++laufendeAuswertung.current
    setFehler('')   // ein neuer Versuch: Der Fehler des vorigen gilt nicht mehr
    const p = new URLSearchParams()
    if (wahl.ort) p.set('locationId', wahl.ort)
    if (wahl.jahr) p.set('jahr', String(wahl.jahr))
    void lies(`/api/kita/auswertung?${p}`).then(r => {
      if (nummer !== laufendeAuswertung.current) return   // eine neuere Auswahl ist schon unterwegs
      if (!r.ok) { setFehler(fehlertext(r.body, 'Die Auswertung konnte nicht geladen werden.')); return }
      const d = r.body as Auswertung
      setA(d)
      // Eine Gruppe, die es in diesem Jahr oder Haus nicht gibt, wählt niemand mehr aus.
      setReihe(alt => (alt === HAUS || d.gruppen.some(g => g.id === alt) ? alt : HAUS))
      setStichtag(alt => alt || vorschlagStichtag(d.heute))
    })
  }, [wahl])

  const ort = a?.locationId ?? ''
  const laufendeMeldung = useRef(0)
  const ladeMeldung = useCallback(async (haus: string, tag: string) => {
    // Auch ein geleertes Feld macht die laufende Anfrage ungültig: Ihre
    // Antwort gehörte zu einem Stichtag, der nicht mehr dasteht.
    const nummer = ++laufendeMeldung.current
    setMeldungFehler('')
    if (!haus || !tag) return
    const r = await lies(`/api/kita/jahresmeldung?locationId=${encodeURIComponent(haus)}&stichtag=${encodeURIComponent(tag)}`)
    if (nummer !== laufendeMeldung.current) return
    if (!r.ok) { setMeldungFehler(fehlertext(r.body, 'Die Meldung konnte nicht berechnet werden.')); setM(null); return }
    setM({ ...(r.body as Meldung), haus })
  }, [])
  useEffect(() => { void ladeMeldung(ort, stichtag) }, [ladeMeldung, ort, stichtag])

  /*
   * GEZEIGT WIRD NUR, WAS ZUR AUSWAHL GEHÖRT.
   *
   * Das gilt für die Vorschau der Jahresmeldung wie für die Tabelle darüber,
   * und es wird nicht mehr „aufgeräumt", sondern ABGELEITET: Die Vorschau
   * trägt ihr Haus und ihren Stichtag, die Auswertung ihr Haus und ihr Jahr —
   * und nur wenn das zu dem passt, was gewählt ist, steht sie da.
   *
   * Davor gab es zwei Fassungen, und beide waren falsch:
   *   1. Die Vorschau wurde beim Auswählen eines Hauses geleert. Wurde das
   *      Haus gewählt, das schon geladen war, blieb sie leer — es wechselte
   *      ja nichts, also lud auch nichts nach.
   *   2. Sie wurde geleert, sobald ein anderes Haus geladen war. Das stimmte
   *      für das Haus, aber nicht für den Stichtag: Wer den Stichtag änderte
   *      und gleich auf „Meldung festhalten" drückte, sah noch die Zahl des
   *      ALTEN Stichtags — und hielt die des NEUEN fest, die er nie vor sich
   *      hatte. Unwiderruflich; eine festgehaltene Meldung ändert niemand mehr.
   * Bei der Tabelle dasselbe im Kleinen: Scheiterte das Laden nach einem
   * Wechsel, stand im Auswahlfeld das neue Haus und darunter, ohne ein Wort,
   * weiter die Zahlen des alten.
   */
  const meldung = m && m.haus === ort ? m : null
  const vorschau = meldung?.vorschau && meldung.vorschau.stichtag === stichtag ? meldung.vorschau : null
  const festgehalten = vorschau ? meldung?.festgehalten.find(f => f.id === meldung.schonFestgehalten) ?? null : null
  const hinweis = abgelehnt && vorschau && !festgehalten && abgelehnt.haus === ort && abgelehnt.stichtag === vorschau.stichtag
    ? abgelehnt.text : ''

  const festhalten = async () => {
    if (!vorschau) return
    setHaelt(true)
    let neu: typeof abgelehnt = null
    try {
      const r = await fetch('/api/kita/jahresmeldung', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        // Festgehalten wird, was DASTEHT: der Stichtag der Vorschau, nicht der
        // des Eingabefelds — und die Zahl geht mit, damit der Server
        // widerspricht, wenn er inzwischen anders zählt.
        body: JSON.stringify({ locationId: ort, stichtag: vorschau.stichtag, gesehen: vorschau.belegt }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) showToast('Meldung festgehalten', 'success')
      else if (d.grund === 'zahl_geaendert') {
        // Kein Hinweis, der nach drei Sekunden verschwindet: Der Satz bleibt
        // neben der neuen Zahl stehen, bis festgehalten oder anders gewählt ist.
        neu = { haus: ort, stichtag: vorschau.stichtag, text: fehlertext(d, 'Die Zahl hat sich geändert.') }
        showToast('Nicht festgehalten — die Zahl hat sich geändert', 'error')
      } else showToast(fehlertext(d, 'Das hat nicht geklappt.'), 'error')
    } catch {
      showToast(KEINE_VERBINDUNG, 'error')
    }
    setAbgelehnt(neu)
    // Der Knopf bleibt gesperrt, bis die neue Zählung dasteht — sonst ließe
    // sich ein zweites Mal auf die Zahl drücken, die gerade abgelehnt wurde.
    await ladeMeldung(ort, stichtag)
    setHaelt(false)
  }

  /** Dieselbe Auswahl noch einmal anfragen. */
  const nochmal = () => setWahl(w => ({ ...w }))

  if (!a) {
    if (fehler) return <Gescheitert text={fehler} nochmal={nochmal} />
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="nachweise-leer">
        <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>
      </div>
    )
  }

  const hausPasst = wahl.ort === null || wahl.ort === a.locationId
  const passt = hausPasst && (wahl.jahr === null || wahl.jahr === a.jahr)
  const zeileVon = (eintrag: { haus: Zeile; gruppen: (Zeile & { unitId: string })[] }): Zeile | null =>
    reihe === HAUS ? eintrag.haus : eintrag.gruppen.find(g => g.unitId === reihe) ?? null
  const gesamt = zeileVon(a.gesamt)
  const laufend = a.jahr === Number(a.heute.slice(0, 4))
  const AUSWAHL = 'h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white'

  return (
    <div className="space-y-5" data-kita="nachweise" data-haus={a.locationId} data-jahr={a.jahr}>
      {/* ── Haus und Jahr ── */}
      <div className="flex flex-wrap gap-3 items-end">
        {a.standorte.length > 1 && (
          <label className="block text-sm font-semibold text-navy">Haus
            <select value={wahl.ort ?? a.locationId} name="nachweis-haus" className={`mt-1.5 block ${AUSWAHL}`}
              onChange={e => setWahl(w => ({ ...w, ort: e.target.value }))}>
              {a.standorte.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
        <label className="block text-sm font-semibold text-navy">Jahr
          <select value={wahl.jahr ?? a.jahr} name="nachweis-jahr" className={`mt-1.5 block ${AUSWAHL}`}
            onChange={e => setWahl(w => ({ ...w, jahr: Number(e.target.value) }))}>
            {a.jahre.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold text-navy">Zeige
          <select value={reihe} name="nachweis-reihe" className={`mt-1.5 block ${AUSWAHL} disabled:opacity-50`}
            disabled={!passt || !!fehler} onChange={e => setReihe(e.target.value)}>
            <option value={HAUS}>das ganze Haus</option>
            {a.gruppen.map(g => <option key={g.id || 'ohne'} value={g.id}>{g.name}</option>)}
          </select>
        </label>
      </div>

      {/* ── Die Belegung des Jahres — oder warum sie nicht dasteht ── */}
      {fehler ? <Gescheitert text={fehler} nochmal={nochmal} /> : !passt ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="nachweise-laedt">
          <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="belegung">
          <div className="flex items-start gap-3">
            <BarChart3 size={20} className="text-teal-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-navy">Belegung {a.jahr}</h2>
              <p className="text-sm text-gray-600 mt-1">
                Wie viele Plätze belegt und wie viele Kinder da waren — je Monat.
                {laufend ? ` Das Jahr läuft noch: gerechnet ist bis ${datumKurz(a.bis)}.` : ''}
              </p>
            </div>
          </div>

          {/* Für den Notfall bleibt das seitliche Schieben — gebraucht wird es
              nicht mehr: Am Telefon stehen kurze Überschriften. */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums" data-kita="belegung-tabelle">
              <thead>
                <tr className="text-xs text-gray-500 text-right">
                  <Kopf lang="Monat" kurz="Monat" links />
                  <Kopf lang="Öffnungstage" kurz="Tage" />
                  <Kopf lang="Ø belegt" kurz="Ø bel." />
                  <Kopf lang="Ø anwesend" kurz="Ø da" />
                  <Kopf lang="Quote" kurz="Quote" />
                  <Kopf lang="Betreuungsstunden" kurz="Std." />
                </tr>
              </thead>
              <tbody>
                {a.monate.map(mo => {
                  const z = zeileVon(mo)
                  return (
                    <tr key={mo.monat} className="border-t border-gray-100 text-right" data-monat={mo.monat}>
                      <td className="text-left py-2 pr-1.5 text-navy">
                        <span className="hidden sm:inline">{MONATE[Number(mo.monat.slice(5)) - 1]}</span>
                        <span className="sm:hidden" aria-hidden="true">{MONATE_KURZ[Number(mo.monat.slice(5)) - 1]}</span>
                      </td>
                      <td className="py-2 px-1.5 sm:px-2" data-feld="tage">{z ? z.oeffnungstage : '—'}</td>
                      <td className="py-2 px-1.5 sm:px-2" data-feld="belegt">{zahl(z?.belegtMittel ?? null)}</td>
                      <td className="py-2 px-1.5 sm:px-2" data-feld="anwesend">{zahl(z?.anwesendMittel ?? null)}</td>
                      <td className="py-2 px-1.5 sm:px-2 whitespace-nowrap" data-feld="quote">{prozent(z?.quote ?? null)}</td>
                      <td className="py-2 pl-1.5 sm:pl-2" data-feld="stunden">{z ? zahl(z.stunden) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-200 text-right font-semibold text-navy" data-kita="belegung-gesamt">
                  <td className="text-left py-2 pr-1.5">
                    <span className="hidden sm:inline">{a.jahr} gesamt</span>
                    <span className="sm:hidden" aria-hidden="true">{a.jahr}</span>
                  </td>
                  <td className="py-2 px-1.5 sm:px-2" data-feld="tage">{gesamt ? gesamt.oeffnungstage : '—'}</td>
                  <td className="py-2 px-1.5 sm:px-2" data-feld="belegt">{zahl(gesamt?.belegtMittel ?? null)}</td>
                  <td className="py-2 px-1.5 sm:px-2" data-feld="anwesend">{zahl(gesamt?.anwesendMittel ?? null)}</td>
                  <td className="py-2 px-1.5 sm:px-2 whitespace-nowrap" data-feld="quote">{prozent(gesamt?.quote ?? null)}</td>
                  <td className="py-2 pl-1.5 sm:pl-2" data-feld="stunden">{gesamt ? zahl(gesamt.stunden) : '—'}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="text-xs text-gray-500 space-y-1" data-kita="belegung-hinweise">
            <p>
              Öffnungstage sind die Tage, an denen mindestens ein Kind da war; gemittelt wird über
              diese Tage. Gezählt wird nur, was die Gruppe bestätigt hat.
            </p>
            <p className="sm:hidden">
              Tage: Öffnungstage · Ø bel.: belegte Plätze im Schnitt · Ø da: anwesende Kinder im Schnitt ·
              Std.: Betreuungsstunden.
            </p>
            {gesamt && gesamt.tageOhneBelegung > 0 && (
              <p data-kita="hinweis-ohne-belegung">
                Für {gesamt.tageOhneBelegung} {gesamt.tageOhneBelegung === 1 ? 'Tag ist' : 'Tage ist'} die Zahl der
                belegten Plätze nicht mehr zu ermitteln — sie liegen hinter der Aufbewahrungsfrist, dort
                steht nur noch, wie viele Kinder da waren.
              </p>
            )}
            {gesamt && gesamt.ohneGehzeit > 0 && (
              <p className="text-amber-800 flex items-start gap-1.5" data-kita="hinweis-ohne-gehzeit">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span>
                  {gesamt.ohneGehzeit === 1 ? 'Ein Aufenthalt hat' : `${gesamt.ohneGehzeit} Aufenthalte haben`} keine
                  Gehzeit: als anwesend gezählt, aber ohne Stunden.
                </span>
              </p>
            )}
            <p>Das ist die Aufzeichnung zur Belegung nach §47 Abs. 2 SGB VIII — keine Abrechnung.</p>
          </div>

          <a href={`/api/kita/auswertung?locationId=${encodeURIComponent(a.locationId)}&jahr=${a.jahr}&format=csv`}
            data-kita="belegung-csv" download
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-navy hover:bg-gray-50">
            <Download size={15} /> Tageweise als Datei (CSV)
          </a>
        </div>
      )}

      {/* ── §324 Die Besetzung im Rückblick — für das Haus und das Jahr, die oben stehen ── */}
      {passt && !fehler && <KitaBesetzungsnachweis haus={a.locationId} jahr={a.jahr} heute={a.heute} />}

      {/* ── §398 Das Verbandbuch — für das Haus und das Jahr, die oben stehen. Ein Verweis, kein Abruf: Gelesen
          (und protokolliert) wird erst, wenn jemand das Blatt wirklich öffnet. ── */}
      {passt && !fehler && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5" data-kita="nachweis-verbandbuch">
          <div className="flex items-start gap-3">
            <BriefcaseMedical size={20} className="text-teal-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="font-bold text-navy">Verbandbuch</h2>
              <p className="text-sm text-gray-600">
                Was in diesem Haus an Erster Hilfe festgehalten wurde — alle Einträge eines Jahres auf einem Blatt,
                für den Träger oder die Unfallkasse. Das Öffnen steht im Zugriffsprotokoll.
              </p>
              {buchjahre(a.heute).includes(a.jahr) ? (
                <a href={`/verbandbuch/${a.locationId}/${a.jahr}`} target="_blank" rel="noreferrer" data-kita="verbandbuch-blatt"
                  className="text-sm font-semibold text-brand-dark inline-flex items-center gap-1.5">
                  <Printer size={14} /> Verbandbuch {a.jahr} ansehen und ausdrucken
                </a>
              ) : (
                <p className="text-sm text-gray-500" data-kita="verbandbuch-zu-alt">
                  Für {a.jahr} gibt es keines mehr: Aufzeichnungen über Erste Hilfe werden fünf Jahre aufbewahrt und dann gelöscht.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Die Jahresmeldung — sie gehört zum Haus, nicht zum Jahr ── */}
      {hausPasst && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="jahresmeldung">
          <div className="flex items-start gap-3">
            <FileCheck2 size={20} className="text-teal-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-navy">Jahresmeldung</h2>
              <p className="text-sm text-gray-600 mt-1">
                &bdquo;Die Zahl der belegten Plätze ist jährlich einmal zu melden&ldquo; (§47 Abs. 1 SGB VIII).
                Gezählt werden die Betreuungsverträge, die am Stichtag laufen — nicht, wer an dem Tag da war.
              </p>
            </div>
          </div>

          <Input type="date" label="Stichtag" name="meldung-stichtag" value={stichtag} max={a.heute}
            onChange={e => setStichtag(e.target.value)} containerClassName="max-w-[14rem]"
            hint="Den Stichtag nennt die Behörde. Vorgeschlagen ist der 1. März." />

          {meldungFehler && <p className="text-sm text-red-700" data-kita="meldung-fehler">{meldungFehler}</p>}

          {!meldungFehler && !vorschau && (
            <p className="text-sm text-gray-500" data-kita="meldung-wartet">
              {stichtag
                ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird gezählt …</span>
                : 'Bitte einen Stichtag wählen.'}
            </p>
          )}

          {vorschau && (
            <div className="space-y-4" data-kita="meldung-vorschau">
              <div className="rounded-xl bg-teal-50 border border-teal-100 px-4 py-3">
                <p className="text-xs text-teal-800">Belegte Plätze am {datumKurz(vorschau.stichtag)}</p>
                <p className="text-4xl font-bold text-teal-900 tabular-nums" data-kita="meldung-zahl">{vorschau.belegt}</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {([['nach Gruppe', vorschau.nachGruppe.map(g => [g.gruppe, g.belegt] as const), 'meldung-gruppen'],
                  ['nach Alter am Stichtag', vorschau.nachAlter.map(g => [g.text, g.belegt] as const), 'meldung-alter'],
                ] as const).map(([titel, zeilen, kennung]) => (
                  <div key={kennung} data-kita={kennung}>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{titel}</p>
                    <table className="w-full text-sm tabular-nums">
                      <tbody>
                        {zeilen.length === 0 && <tr><td className="py-1.5 text-gray-500">—</td></tr>}
                        {zeilen.map(([name, n]) => (
                          <tr key={name} className="border-t border-gray-100">
                            <td className="py-1.5 pr-3 text-navy">{name}</td>
                            <td className="py-1.5 text-right font-semibold">{n}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Die beiden Aufteilungen dienen der Einordnung; gemeldet wird die Zahl oben.
              </p>

              {festgehalten ? (
                <div className="rounded-xl border border-gray-200 px-4 py-3 space-y-1" data-kita="meldung-steht">
                  <p className="text-sm text-navy font-semibold">
                    Für diesen Stichtag ist eine Meldung festgehalten: {festgehalten.belegt} belegte Plätze.
                  </p>
                  {festgehalten.belegt !== vorschau.belegt && (
                    <p className="text-sm text-amber-800" data-kita="meldung-weicht-ab">
                      Heute gezählt wären es {vorschau.belegt} — seither hat sich an den Akten etwas geändert.
                      Die festgehaltene Meldung bleibt, wie sie ist.
                    </p>
                  )}
                  <a href={`/jahresmeldung/${festgehalten.id}`} target="_blank" rel="noreferrer"
                    className="text-sm font-semibold text-brand-dark inline-flex items-center gap-1.5">
                    <Printer size={14} /> Ansehen und ausdrucken
                  </a>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {hinweis && (
                    <p className="text-sm text-amber-800 flex items-start gap-1.5" data-kita="meldung-abgelehnt" role="alert">
                      <AlertTriangle size={15} className="shrink-0 mt-0.5" /> <span>{hinweis}</span>
                    </p>
                  )}
                  <Button onClick={festhalten} disabled={haelt} data-kita="meldung-festhalten">
                    <FileCheck2 size={16} /> Meldung festhalten
                  </Button>
                  <p className="text-xs text-gray-500">
                    Festgehalten wird die Zahl von jetzt. Sie lässt sich danach nicht mehr ändern — sie ist
                    die Aufzeichnung darüber, was gemeldet wurde.
                  </p>
                </div>
              )}
            </div>
          )}

          {meldung && meldung.festgehalten.length > 0 && (
            <div data-kita="meldung-liste">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Festgehaltene Meldungen</p>
              <ul className="divide-y divide-gray-100">
                {meldung.festgehalten.map(f => (
                  <li key={f.id} className="py-2 flex items-center gap-3 text-sm" data-meldung={f.id}>
                    <span className="text-navy font-semibold tabular-nums">{datumKurz(f.stichtag)}</span>
                    <span className="text-gray-600 flex-1">{f.belegt} belegte Plätze</span>
                    <a href={`/jahresmeldung/${f.id}`} target="_blank" rel="noreferrer"
                      className="text-brand-dark font-semibold inline-flex items-center gap-1.5 shrink-0">
                      <Printer size={14} /> Ansehen
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
