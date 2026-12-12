'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, ShieldCheck, Eye, Eraser, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { zugriffFuerLeitung } from '@/lib/kita/zugriffsarten'

/**
 * §302 Datenschutz & Fristen der Kita-Edition.
 *
 * Diese Seite ist die Antwort auf die erste Frage jedes
 * Datenschutzbeauftragten: Was wird gespeichert, wie lange, und was
 * geschieht danach? Sie zeigt das Löschkonzept so, wie es im Programm
 * wirklich läuft — aus derselben Quelle, aus der auch gelöscht wird.
 *
 * Die Standortleitung liest. Die Träger-Ebene stellt die Fristen, löst das
 * Aufräumen aus und öffnet — mit Anlass — das Zugriffsprotokoll.
 */

interface Einstellungen {
  aufbewahrungJahre: number
  protokollTage: number
  aufgeraeumtAm: string | null
  stichtag: string
  grenzen: {
    aufbewahrungJahre: { von: number; bis: number }
    protokollTage: { von: number; bis: number }
  }
  kontaktNachlaufTage: number
  darfAendern: boolean
  loeschkonzept: {
    id: string; bezeichnung: string; beschreibung: string
    behandlung: 'loeschen' | 'anonymisieren'; wann: string
    grundlage: string | null; begruendung: string
  }[]
}

interface Zugriffszeile {
  am: string; art: string; wer: string; gruppe: string | null; mitKind: boolean
  /** §385 Geschah es an einem Gruppengerät: dessen Name. Sonst `null`. */
  geraet: string | null
}

const datumKurz = (iso: string | null) => {
  if (!iso) return '—'
  const [j, m, t] = iso.split('-')
  return t && m ? `${t}.${m}.${j}` : iso
}


const BERICHT_TEXT: Record<string, string> = {
  aufenthalteAnonymisiert: 'Anwesenheiten, deren Namen entfernt wurden',
  belegungstage: 'Tage, für die eine Belegungszahl geschrieben wurde',
  notizenGeloescht: 'Notizen im Gruppenbuch gelöscht',
  termineGeloescht: 'Termine gelöscht',
  teilnahmenGeloescht: 'Einträge auf den Listen von Terminen gelöscht',
  abstimmungenGeloescht: 'Abstimmungen gelöscht',
  abstimmungsantwortenGeloescht: 'Antworten auf Abstimmungen gelöscht',
  betreuungsstaendeGeloescht: 'Frühere Betreuungszeiten gelöscht',
  aktenwerteGeloescht: 'Weitere Angaben in der Akte gelöscht',
  heimwegeGeloescht: 'Feste Heimwege gelöscht',
  chipsGeloescht: 'Chips entfernt',
  vorfaelleGeloescht: 'Aufzeichnungen über Erste Hilfe gelöscht (nach fünf Jahren)',
  erklaerungenGeloescht: 'Erklärungen der Eltern gelöscht',
  einwilligungenGeloescht: 'Antworten auf Einwilligungen gelöscht',
  abmeldungenGeloescht: 'Abmeldungen gelöscht',
  gruendeGeloescht: 'Abwesenheitsgründe gelöscht',
  kontakteGeloescht: 'Kontakte gelöscht',
  hinweiseGeloescht: 'Hinweise gelöscht',
  kinderGeloescht: 'Kinder restlos entfernt',
  zugriffeGeloescht: 'Protokolleinträge gelöscht',
  bestaetigungenEntkoppelt: 'Bestätigungen von der Person gelöst',
  elternmeldungenGeloescht: 'Meldungen der Eltern gelöscht, die nie bestätigt wurden',
  meldungenGeloescht: 'Meldungen „nicht erschienen" gelöscht',
  elternkontenEntfernt: 'Eltern-Zugänge entfernt, an denen kein Kind mehr hing',
  geraeteGeloescht: 'Geräte für Mitteilungen entfernt, deren Zugang an keinem Kind mehr hing',
  pinsGeloescht: 'PINs für das Gruppengerät gelöscht, hinter denen niemand mehr im Haus arbeitet',
  gruppengeraeteGeloescht: 'Ausgeschaltete Gruppengeräte entfernt, die kein Protokolleintrag mehr nennt',
}

export function KitaFristen() {
  const { showToast } = useToast()
  const [e, setE] = useState<Einstellungen | null>(null)
  const [fehler, setFehler] = useState('')
  const [jahre, setJahre] = useState('')
  const [tage, setTage] = useState('')
  const [meldung, setMeldung] = useState('')
  const [bericht, setBericht] = useState<Record<string, number | string> | null>(null)
  const [raeumt, setRaeumt] = useState(false)

  /*
   * Die beiden Eingabefelder werden EINMAL aus der Antwort des Servers
   * gefüllt und danach nur noch nach einem gelungenen Speichern.
   *
   * Vorher setzte jedes Nachladen sie neu. Kam eine Antwort spät an — nach
   * „Jetzt aufräumen", oder weil die Seite zweimal lud —, überschrieb sie,
   * was gerade getippt worden war: Man trug 7 ein, drückte Speichern, und
   * gespeichert wurde die alte 5, ohne jede Meldung. Aufgefallen in der
   * Browser-Prüfung, nicht beim Hinsehen.
   */
  const felderGefuellt = useRef(false)
  const laden = useCallback(async (felderNeu = false) => {
    const r = await fetch('/api/kita/einstellungen')
    const d = await r.json().catch(() => ({}))
    if (r.ok) {
      setE(d); setFehler('')
      if (felderNeu || !felderGefuellt.current) {
        setJahre(String(d.aufbewahrungJahre)); setTage(String(d.protokollTage))
        felderGefuellt.current = true
      }
    } else setFehler(fehlertext(d, 'Die Fristen konnten nicht geladen werden.'))
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!e) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const speichern = async () => {
    setMeldung('')
    const r = await fetch('/api/kita/einstellungen', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aufbewahrungJahre: Number(jahre), protokollTage: Number(tage) }),
    })
    const d = await r.json().catch(() => ({}))
    if (r.ok) { showToast('Fristen gespeichert', 'success'); await laden(true) }
    else setMeldung(fehlertext(d, 'Die Fristen konnten nicht gespeichert werden.'))
  }

  const aufraeumen = async () => {
    setRaeumt(true); setMeldung('')
    const r = await fetch('/api/kita/aufraeumen', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    })
    const d = await r.json().catch(() => ({}))
    setRaeumt(false)
    if (r.ok) { setBericht(d.bericht); await laden() }
    else setMeldung(fehlertext(d, 'Das Aufräumen ist gescheitert.'))
  }

  // Seit wann nichts mehr durchgelaufen ist — mehr als eine Woche ist ein Befund.
  const tageSeitLauf = e.aufgeraeumtAm
    ? Math.round((Date.now() - Date.parse(`${e.aufgeraeumtAm}T00:00:00Z`)) / 86400000)
    : null

  return (
    <div className="space-y-4" data-kita="fristen">
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck size={20} className="text-teal-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-navy">Zahlen bleiben, Namen gehen</h2>
            <p className="text-sm text-gray-600 mt-1">
              Wer wann da war, bleibt so lange mit Namen gespeichert, wie es das Gesetz
              verlangt — danach bleibt nur die Zahl der Kinder je Gruppe und Tag. Begrenzt
              ist nicht, wie lange es Daten gibt, sondern wie lange sie einem Kind
              zuzuordnen sind (Art. 5 Abs. 1 lit. e DSGVO).
            </p>
            {/* §325 Seit dem Rückblick auf die Besetzung bleibt mehr als eine Zahl — das steht hier, nicht nur dort. */}
            <p className="text-sm text-gray-600 mt-1" data-kita="fristen-besetzung">
              Wo eine Besetzungsregel eingestellt ist, bleibt außerdem der Rückblick auf die Besetzung: je
              Gruppe und Tag, wie viele Kinder welchen Alters wann da waren und wie viele Fachkräfte — ohne
              einen Namen, weder eines Kindes noch einer Fachkraft.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-2xl font-bold text-navy tabular-nums" data-kita="aufbewahrung">{e.aufbewahrungJahre} Jahre</p>
            <p className="text-xs text-gray-500">Anwesenheiten mit Namen, ab Ende des Jahres</p>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-2xl font-bold text-navy tabular-nums">{datumKurz(e.stichtag)}</p>
            <p className="text-xs text-gray-500">bis zu diesem Tag sind sie schon ohne Namen</p>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-2xl font-bold text-navy tabular-nums">{e.protokollTage} Tage</p>
            <p className="text-xs text-gray-500">bleibt das Zugriffsprotokoll</p>
          </div>
        </div>

        <p className={`text-xs flex items-start gap-2 ${
          tageSeitLauf === null || tageSeitLauf > 7 ? 'text-amber-800' : 'text-gray-500'}`} data-kita="letzter-lauf">
          {(tageSeitLauf === null || tageSeitLauf > 7) && <AlertTriangle size={13} className="shrink-0 mt-0.5" />}
          {e.aufgeraeumtAm
            ? `Zuletzt aufgeräumt am ${datumKurz(e.aufgeraeumtAm)}.`
            : 'Der Aufräumlauf ist noch nie gelaufen.'}
          {' '}Er läuft von selbst einmal am Tag, sobald jemand aus der Einrichtung das
          Programm öffnet.
        </p>
      </div>

      {/* ── Das Löschkonzept ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
        <h2 className="font-bold text-navy">Was mit welchen Daten geschieht</h2>
        <div className="divide-y divide-gray-100">
          {e.loeschkonzept.map(d => (
            <div key={d.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-3 flex-wrap">
                <p className="font-semibold text-navy text-sm flex-1 min-w-[160px]">{d.bezeichnung}</p>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  d.behandlung === 'anonymisieren' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                  {d.behandlung === 'anonymisieren' ? 'Namen werden entfernt' : 'wird gelöscht'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{d.beschreibung}</p>
              <p className="text-xs text-navy mt-1.5"><strong>Wann:</strong> {d.wann}</p>
              {d.grundlage && <p className="text-xs text-gray-500">{d.grundlage}</p>}
              <p className="text-xs text-gray-500 mt-1">{d.begruendung}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400">
          Kontakte bleiben nach dem Ende der Betreuung noch {e.kontaktNachlaufTage} Tage —
          das fängt ein versehentlich eingetragenes Enddatum auf.
        </p>
      </div>

      {/* ── Fristen stellen ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
        <h2 className="font-bold text-navy">Fristen</h2>
        {!e.darfAendern ? (
          <p className="text-sm text-gray-500">
            Die Fristen legt der Träger fest. Als Standortleitung sehen Sie, was gilt.
          </p>
        ) : (
          <>
            {meldung && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="fristen-meldung">{meldung}</p>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Aufbewahrung der Anwesenheiten (Jahre)" name="kita-jahre" type="number"
                min={e.grenzen.aufbewahrungJahre.von} max={e.grenzen.aufbewahrungJahre.bis}
                value={jahre} onChange={x => setJahre(x.target.value)}
                hint={`Mindestens ${e.grenzen.aufbewahrungJahre.von} Jahre (§47 Abs. 2 SGB VIII). Länger, wenn Landesrecht oder der Zuwendungsbescheid es verlangen.`} />
              <Input label="Zugriffsprotokoll (Tage)" name="kita-tage" type="number"
                min={e.grenzen.protokollTage.von} max={e.grenzen.protokollTage.bis}
                value={tage} onChange={x => setTage(x.target.value)}
                hint={`Zwischen ${e.grenzen.protokollTage.von} und ${e.grenzen.protokollTage.bis} Tagen.`} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={speichern} data-kita="fristen-speichern">Fristen speichern</Button>
              <Button size="sm" variant="ghost" className="border border-gray-200" loading={raeumt} onClick={aufraeumen}>
                <Eraser size={15} /> Jetzt aufräumen
              </Button>
            </div>
            {bericht && (
              <div className="rounded-xl bg-gray-50 p-3 text-xs text-navy space-y-0.5" data-kita="bericht">
                <p className="font-semibold">Aufgeräumt bis einschließlich {datumKurz(String(bericht.stichtag))}:</p>
                {Object.entries(BERICHT_TEXT).map(([feld, text]) => (
                  <p key={feld} className="flex justify-between gap-3">
                    <span className="text-gray-500">{text}</span>
                    <span className="tabular-nums font-semibold">{bericht[feld] ?? 0}</span>
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {e.darfAendern && <Protokolleinsicht />}
    </div>
  )
}

/**
 * Das Zugriffsprotokoll — nur für den Träger, nur mit Anlass, nur ein
 * Ausschnitt. Die Einsicht steht selbst im Protokoll.
 */
function Protokolleinsicht() {
  const heute = new Date().toISOString().slice(0, 10)
  const vorWoche = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  const [grund, setGrund] = useState('')
  const [von, setVon] = useState(vorWoche)
  const [bis, setBis] = useState(heute)
  const [zeilen, setZeilen] = useState<Zugriffszeile[] | null>(null)
  const [gekuerzt, setGekuerzt] = useState(false)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(false)

  const oeffnen = async () => {
    setLaedt(true); setFehler('')
    const frage = new URLSearchParams({ grund, von, bis })
    const r = await fetch(`/api/kita/zugriffe?${frage}`)
    const d = await r.json().catch(() => ({}))
    setLaedt(false)
    if (r.ok) { setZeilen(d.zeilen ?? []); setGekuerzt(!!d.gekuerzt) }
    else { setZeilen(null); setFehler(fehlertext(d, 'Das Protokoll konnte nicht geöffnet werden.')) }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3" data-kita="protokoll">
      <div className="flex items-start gap-3">
        <Eye size={18} className="text-gray-400 shrink-0 mt-0.5" />
        <div>
          <h2 className="font-bold text-navy">Zugriffsprotokoll</h2>
          <p className="text-sm text-gray-600 mt-1">
            Wer wann die Liste einer Gruppe, die Akte oder die Kontakte eines Kindes geöffnet hat. Es
            wird nur aus gegebenem Anlass geöffnet, und jede Einsicht wird selbst
            festgehalten — mit Ihrem Namen und dem Anlass.
          </p>
          <p className="text-xs text-gray-500 mt-1.5">
            Das Protokoll zeichnet das Verhalten von Beschäftigten auf. Wo es einen
            Betriebsrat gibt, ist es mitbestimmungspflichtig (§87 Abs. 1 Nr. 6 BetrVG).
            Eine Auswertung je Fachkraft gibt es bewusst nicht.
          </p>
        </div>
      </div>
      <Input label="Anlass" name="kita-anlass" value={grund} onChange={e => setGrund(e.target.value)}
        placeholder="z. B. Beschwerde der Eltern vom 3. Dezember" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Von" type="date" value={von} onChange={e => setVon(e.target.value)} />
        <Input label="Bis" type="date" value={bis} onChange={e => setBis(e.target.value)} hint="Höchstens 31 Tage." />
      </div>
      {fehler && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="protokoll-fehler">{fehler}</p>}
      <Button size="sm" variant="secondary" loading={laedt} onClick={oeffnen} data-kita="protokoll-oeffnen">
        Protokoll öffnen
      </Button>

      {zeilen && (
        <div className="space-y-1.5" data-kita="protokoll-zeilen">
          <p className="text-xs text-gray-500">
            {zeilen.length} {zeilen.length === 1 ? 'Eintrag' : 'Einträge'}
            {gekuerzt && ' — es werden die jüngsten 500 gezeigt; bitte den Zeitraum verkleinern.'}
          </p>
          <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
            {zeilen.map((z, i) => (
              <div key={i} className="px-3 py-2 text-xs flex flex-wrap gap-x-3 gap-y-0.5">
                <span className="tabular-nums text-gray-500 w-32">
                  {/* §386 In der Zeit von Berlin — ein Protokoll, das je nach Rechner einen anderen Tag nennt, ist keines. */}
                  {new Date(z.am).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Berlin' })}
                </span>
                <span className="font-semibold text-navy">{z.wer}</span>
                <span className={z.art === 'notausgang' ? 'text-amber-800 font-semibold' : 'text-gray-600'}>
                  {zugriffFuerLeitung(z.art)}
                </span>
                {z.gruppe && <span className="text-gray-500">{z.gruppe}</span>}
                {/* §385 Am Tablet im Gruppenraum steht der Name der Fachkraft, deren PIN es geöffnet hat —
                    und hier, dass es am Tablet war und an welchem. */}
                {z.geraet && <span className="text-gray-500" data-kita="protokoll-geraet">am Gruppengerät &bdquo;{z.geraet}&ldquo;</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
