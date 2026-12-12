'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BriefcaseMedical, RefreshCw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useKitaAbruf } from '@/lib/kita/abruf'
import { fehlertext } from '@/lib/kita/fehlertext'
import { VORFALL, vorfallPruefen, nachtragPruefen, rueckzugPruefen, type Vorfallinhalt } from '@/lib/kita/vorfall'

/**
 * §396 Vorfälle und Erste Hilfe in der Gruppenliste — zwei Bausteine:
 *
 *   `Vorfallformular`  im Blatt eines Kindes: festhalten, dass ihm Erste
 *                      Hilfe geleistet wurde.
 *   `Verbandbuch`      ein Knopf in der Liste und das Fenster dahinter: was
 *                      die Gruppe heute wissen muss, nachtragen, „Eltern
 *                      informiert", zurückziehen.
 *
 * Die Regeln stehen auf dem Server (`lib/kita/vorfall.ts`, §394/§395); diese
 * Datei zeigt, was er durchlässt, und prüft eine Eingabe mit DERSELBEN Regel
 * vor, damit der Fehler am Feld steht und nicht erst nach dem Abschicken.
 *
 * §1 EIN KNOPF, KEIN ABSCHNITT
 * Wie bei den Einwilligungen (§369): Die Liste lädt bei jedem Buchen neu, und
 * was im Verbandbuch steht, ist Gesundheit. In der Liste steht deshalb nur,
 * DASS etwas festgehalten ist (am Kind und auf dem Knopf); der Inhalt lädt
 * erst beim Öffnen, und jedes Öffnen steht im Zugriffsprotokoll.
 *
 * §2 DER STAND IST VON JETZT
 * Das Fenster lädt bei jedem Öffnen, nach jeder Handlung und wenn die App
 * wieder in den Vordergrund kommt, während es offen ist. Scheitert das
 * Laden, bleibt der alte Stand nicht stehen.
 *
 * §3 EINE HANDLUNG ZUR ZEIT
 * Solange eine Anfrage unterwegs ist, ruhen die Knöpfe des Fensters — auch
 * „Schließen" nicht: Wer mitten im Speichern schließt, soll schließen können.
 *
 * §4 NICHTS WIRD GERATEN
 * „War eine ärztliche Behandlung nötig?" hat keine Vorauswahl. Ein Formular,
 * das mit „Nein" beginnt, hält am Ende fest, was niemand entschieden hat.
 */

interface Eintrag {
  id: string
  kindId: string
  kind: string
  datum: string
  um: string
  inhalt: Vorfallinhalt | null
  eingetragenVon: string
  eingetragenAm: string
  nachgetragen: boolean
  elternInformiert: { am: string; von: string } | null
  zurueckgezogen: { am: string; von: string; grund: string | null } | null
  zurueckziehbar: boolean
  nachtraege: { id: string; text: string | null; von: string; am: string }[]
}

const KEIN_NETZ = 'Kein Netz — das Verbandbuch lässt sich gerade nicht laden.'
const BERLIN = { timeZone: 'Europe/Berlin' } as const
const uhrzeit = (iso: string) => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', ...BERLIN }).format(new Date(iso))
// Mit Jahr: In der Akte stehen auch Einträge von vor Jahren.
const tagKurz = (tag: string) => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${tag.slice(0, 4)}`
const tagUndZeit = (iso: string) =>
  new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', ...BERLIN }).format(new Date(iso))

const FELD = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-navy'
const MARKE = 'block text-xs font-semibold text-gray-600 mb-1'

// ── Das Formular im Blatt des Kindes ───────────────────────────────────────

export function Vorfallformular({ kind, tag, jetzt, ruht, mitTag, senden, onFertig, onAbbrechen }: {
  kind: { id: string; vorname: string; nachname: string }
  /** Der Tag im Betrieb — festgehalten wird für heute. */
  tag: string
  /** Die Uhrzeit im Betrieb, wie die Liste sie rechnet. */
  jetzt: string
  /**
   * Ruht die Liste gerade — weil eine Anfrage unterwegs ist ODER weil sie sich eben von selbst geändert hat
   * (§359)? Dann ruhen auch die Knöpfe hier. Der Name ist mit Absicht ein anderer als in der Liste: Was das
   * Blatt hereinreicht, enthält die Pause schon.
   */
  ruht: boolean
  /**
   * §397 In der Kinderakte: mit einem Feld für den Tag — die Leitung trägt auch für einen vergangenen Tag nach.
   * In der Gruppenliste gibt es das Feld nicht; dort wird für heute festgehalten.
   */
  mitTag?: boolean
  /** Der Weg der Liste: schickt ab, lädt die Liste neu und reicht den Notausgang mit. */
  senden: (pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>) =>
    Promise<{ ok: boolean; body: Record<string, unknown> }>
  onFertig: () => void
  onAbbrechen: () => void
}) {
  const [um, setUm] = useState(jetzt)
  /** §397 Der Tag des Vorfalls — nur mit `mitTag` wählbar, sonst heute. */
  const [wann, setWann] = useState(tag)
  const [ort, setOrt] = useState('')
  const [hergang, setHergang] = useState('')
  const [verletzung, setVerletzung] = useState('')
  const [ersteHilfe, setErsteHilfe] = useState('')
  const [ersthelfer, setErsthelfer] = useState('')
  const [zeugen, setZeugen] = useState('')
  const [arzt, setArzt] = useState<boolean | null>(null)
  const [elternInformiert, setElternInformiert] = useState(false)
  const [fehler, setFehler] = useState<{ feld: string; text: string } | null>(null)
  /** Nach dem Festhalten: was die Antwort dazusagt — und erst mit „Verstanden" geht das Blatt zu. */
  const [danach, setDanach] = useState<string[] | null>(null)

  /*
   * Ein Fehler gilt der Eingabe, die abgeschickt wurde. Sobald jemand etwas ändert, ist er überholt und geht —
   * in der ersten Fassung blieb „Bitte angeben, ob eine ärztliche Behandlung nötig war" rot unter den Knöpfen
   * stehen, nachdem „Nein" längst gewählt war (gesehen auf dem Bild der Prüfung).
   */
  useEffect(() => { setFehler(null) }, [um, ort, hergang, verletzung, ersteHilfe, ersthelfer, zeugen, arzt, elternInformiert])
  useEffect(() => { setFehler(null) }, [wann])

  const abschicken = async () => {
    const roh = {
      kindId: kind.id, um, ort, hergang, verletzung, ersteHilfe, ersthelfer,
      zeugen: zeugen.trim() ? zeugen : null, ...(arzt === null ? {} : { arzt }), elternInformiert,
      ...(mitTag ? { tag: wann } : {}),
    }
    // Dieselbe Regel wie auf dem Server — der Fehler steht dann am Feld, bevor etwas hinausgeht.
    const p = vorfallPruefen(roh, wann, { tag, uhrzeit: jetzt >= um ? jetzt : um })
    if (!p.ok) { setFehler({ feld: p.feld, text: p.text }); return }
    setFehler(null)
    const r = await senden('/api/kita/vorfaelle', 'POST', roh)
    if (!r.ok) {
      setFehler({ feld: typeof r.body.feld === 'string' ? r.body.feld : '', text: fehlertext(r.body, 'Das hat nicht geklappt — nichts wurde festgehalten.') })
      return
    }
    const saetze: string[] = []
    if (r.body.schonDa === true) saetze.push('Dieser Vorfall war schon festgehalten — es ist bei dem einen Eintrag geblieben.')
    if (typeof r.body.hinweis === 'string' && r.body.hinweis) saetze.push(r.body.hinweis)
    if (saetze.length > 0) setDanach(saetze)
    else onFertig()
  }

  if (danach) {
    return (
      <div className="space-y-4" data-kita="vorfall-danach">
        <p className="text-sm font-semibold text-teal-800">Festgehalten.</p>
        {danach.map(satz => (
          <p key={satz} className="text-sm text-navy bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">{satz}</p>
        ))}
        <Button className="w-full h-12" onClick={onFertig} data-kita="vorfall-verstanden">Verstanden</Button>
      </div>
    )
  }

  const rot = (feld: string) => (fehler?.feld === feld ? ' border-red-400 bg-red-50' : '')
  const text = (name: keyof typeof VORFALL.laenge, wert: string, setzen: (w: string) => void, marke: string, platz: string) => (
    <label className="block">
      <span className={MARKE}>{marke}</span>
      <input name={name} value={wert} onChange={e => setzen(e.target.value)} maxLength={VORFALL.laenge[name]}
        placeholder={platz} autoComplete="off" className={`${FELD} min-h-[44px]${rot(name)}`} />
    </label>
  )

  return (
    <div className="space-y-3.5" data-kita="vorfallformular">
      {mitTag ? (
        <p className="text-xs text-gray-600">
          Auch für einen vergangenen Tag: Der Eintrag zeigt dann von selbst, dass er später geschrieben wurde. Er
          lässt sich danach nicht mehr ändern, nur ergänzen — oder zurückziehen, falls er beim falschen Kind steht.
        </p>
      ) : (
        <p className="text-xs text-gray-600">
          Festgehalten wird für heute. Der Eintrag lässt sich danach nicht mehr ändern, nur ergänzen — und in der
          ersten halben Stunde zurückziehen, falls er beim falschen Kind gelandet ist.
        </p>
      )}

      {mitTag && (
        <label className="block">
          <span className={MARKE}>An welchem Tag?</span>
          {/* Mit dem Tag geht die vorbelegte Uhrzeit: Die jetzige wäre für gestern geraten, nicht gewusst. */}
          <input type="date" name="tag" value={wann} max={tag}
            onChange={e => { setWann(e.target.value); if (e.target.value !== tag) setUm('') }}
            className={`${FELD} min-h-[44px]`} />
        </label>
      )}

      <label className="block">
        <span className={MARKE}>Wann ist es geschehen?</span>
        <input type="time" name="um" value={um} onChange={e => setUm(e.target.value)} className={`${FELD} min-h-[44px]${rot('um')}`} />
      </label>
      {text('ort', ort, setOrt, 'Wo?', 'Garten, Gruppenraum, Turnhalle …')}
      <label className="block">
        <span className={MARKE}>Was ist geschehen?</span>
        <textarea name="hergang" value={hergang} onChange={e => setHergang(e.target.value)} maxLength={VORFALL.laenge.hergang}
          rows={3} className={`${FELD}${rot('hergang')}`} />
      </label>
      {text('verletzung', verletzung, setVerletzung, 'Welche Verletzung ist zu sehen?', 'auch: keine sichtbare')}
      {text('ersteHilfe', ersteHilfe, setErsteHilfe, 'Welche Erste Hilfe wurde geleistet?', 'gekühlt, Pflaster, getröstet und beobachtet …')}
      {text('ersthelfer', ersthelfer, setErsthelfer, 'Wer hat geholfen?', 'Vor- und Nachname')}
      {text('zeugen', zeugen, setZeugen, 'Wer hat es gesehen? (freiwillig)', '')}

      <div>
        <span className={MARKE}>War eine ärztliche Behandlung nötig?</span>
        <div className={`grid grid-cols-2 gap-2 rounded-xl${fehler?.feld === 'arzt' ? ' ring-2 ring-red-300' : ''}`} data-kita="vorfall-arzt">
          {([['ja', true], ['nein', false]] as const).map(([wort, wert]) => (
            <button key={wort} type="button" onClick={() => setArzt(wert)} aria-pressed={arzt === wert} data-kita={`vorfall-arzt-${wort}`}
              className={`min-h-[44px] rounded-xl border text-sm font-semibold ${arzt === wert ? 'border-teal-700 bg-teal-50 text-teal-900' : 'border-gray-200 text-navy'}`}>
              {wort === 'ja' ? 'Ja' : 'Nein'}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 min-h-[44px]">
        <input type="checkbox" name="elternInformiert" checked={elternInformiert} onChange={e => setElternInformiert(e.target.checked)}
          className="w-5 h-5 shrink-0" />
        <span className="text-sm text-navy">Die Eltern sind schon informiert</span>
      </label>

      {fehler && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" role="alert" data-kita="vorfall-fehler">
          {fehler.text}
        </p>
      )}

      <div className="flex gap-2">
        <Button className="flex-1 h-12" disabled={ruht} onClick={() => void abschicken()} data-kita="vorfall-senden">
          Festhalten
        </Button>
        <Button variant="ghost" className="h-12 border border-gray-200" disabled={ruht} onClick={onAbbrechen} data-kita="vorfall-abbrechen">
          Abbrechen
        </Button>
      </div>
    </div>
  )
}

// ── Der Knopf in der Liste und das Fenster dahinter ────────────────────────

export function Verbandbuch({ unitId, kindId, notausgang, kinder, onAenderung }: {
  /** Nur für die Leitung: welche Gruppe. Die Fachkraft bekommt die ihres Dienstes, das Tablet die seine. */
  unitId?: string
  /**
   * §397 In der Kinderakte: alles zu EINEM Kind, auch Älteres und Zurückgezogenes — die Sicht der Leitung (der
   * Server gibt sie nur ihr). Dann zählen `unitId`, der Notausgang und `kinder` nicht.
   */
  kindId?: string
  /** Ist die Liste über den Notausgang offen? Dann geht auch das Verbandbuch nur darüber auf. */
  notausgang: boolean
  /** Was die Liste je Kind weiß — nur dass, wann und ob offen (`ersteHilfeFuerListe`). */
  kinder: { ersteHilfe?: { um: string | null; offen: boolean } | null }[]
  /** Nach einer Handlung: Die Liste soll neu laden, damit die Zeilen der Kinder stimmen. */
  onAenderung: () => void
}) {
  const abruf = useKitaAbruf()
  const [offen, setOffen] = useState(false)
  const [laedt, setLaedt] = useState(false)
  const [stand, setStand] = useState<{ eintraege: Eintrag[]; heute: string } | null>(null)
  const [fehler, setFehler] = useState('')
  /** Die Meldung zu EINEM Eintrag — die Absage einer Handlung steht bei ihm, nicht über dem Fenster. */
  const [meldung, setMeldung] = useState<{ id: string; text: string } | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  const [nachtrag, setNachtrag] = useState<Record<string, string>>({})
  /** Bei welchem Eintrag gerade nach der Begründung fürs Zurückziehen gefragt wird. */
  const [zurueck, setZurueck] = useState<string | null>(null)
  const [grund, setGrund] = useState('')
  const lauf = useRef(0)

  const laden = useCallback(async (vonSelbst = false) => {
    const meiner = ++lauf.current
    setLaedt(true); setFehler('')
    // §2 Was dasteht, ist ab jetzt überholt.
    setStand(null)
    let neu: { eintraege: Eintrag[]; heute: string } | null = null
    let warum = ''
    try {
      const frage = new URLSearchParams()
      if (kindId) frage.set('kindId', kindId)
      else {
        if (unitId) frage.set('unitId', unitId)
        if (notausgang) frage.set('notausgang', '1')
      }
      const r = await abruf(`/api/kita/vorfaelle?${frage}`, undefined, { vonSelbst })
      const d = await r.json().catch(() => ({})) as Record<string, unknown>
      if (r.ok && Array.isArray(d.eintraege) && typeof d.heute === 'string') neu = { eintraege: d.eintraege as Eintrag[], heute: d.heute }
      else warum = r.status === 503 && d.error === 'offline' ? KEIN_NETZ : fehlertext(d, 'Das Verbandbuch konnte nicht geladen werden.')
    } catch {
      warum = KEIN_NETZ
    }
    if (meiner !== lauf.current) return
    setStand(neu); setFehler(warum); setLaedt(false)
  }, [unitId, kindId, notausgang, abruf])

  const oeffnen = () => { setOffen(true); setMeldung(null); void laden() }
  const schliessen = () => {
    lauf.current++
    setOffen(false); setStand(null); setFehler(''); setLaedt(false); setMeldung(null); setNachtrag({}); setZurueck(null); setGrund('')
  }

  useEffect(() => {
    if (!offen) return
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [offen, laden])

  /** Eine Handlung an einem Eintrag: abschicken, dann Fenster UND Liste neu laden. */
  const handeln = async (id: string, pfad: string, daten: Record<string, unknown>): Promise<boolean> => {
    if (arbeitet) return false
    setArbeitet(true); setMeldung(null)
    let gut = false
    try {
      const r = await abruf(pfad, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...daten, ...(notausgang ? { notausgang: true } : {}) }),
      })
      const d = await r.json().catch(() => ({})) as Record<string, unknown>
      gut = r.ok
      if (!r.ok) setMeldung({ id, text: fehlertext(d, 'Das hat nicht geklappt.') })
    } catch {
      setMeldung({ id, text: 'Keine Verbindung — nichts wurde gespeichert.' })
    }
    setArbeitet(false)
    // Auch nach einer Absage neu laden: Sie heißt meistens, dass jemand anderes schneller war.
    await laden()
    onAenderung()
    return gut
  }

  const nachtragen = async (e: Eintrag) => {
    const p = nachtragPruefen(nachtrag[e.id] ?? '')
    if (!p.ok) { setMeldung({ id: e.id, text: p.text }); return }
    if (await handeln(e.id, `/api/kita/vorfaelle/${e.id}`, { text: p.text })) setNachtrag(n => ({ ...n, [e.id]: '' }))
  }
  const zurueckziehen = async (e: Eintrag) => {
    const p = rueckzugPruefen(grund)
    if (!p.ok) { setMeldung({ id: e.id, text: p.text }); return }
    if (await handeln(e.id, `/api/kita/vorfaelle/${e.id}/zurueckziehen`, { grund: p.grund })) { setZurueck(null); setGrund('') }
  }

  const heute = kinder.filter(k => k.ersteHilfe?.um).length
  const nochOffen = kinder.filter(k => k.ersteHilfe?.offen).length
  const unterzeile = heute === 0 && nochOffen === 0
    ? 'Erste Hilfe: heute ist nichts festgehalten'
    : [
      heute > 0 ? `Erste Hilfe heute bei ${heute} ${heute === 1 ? 'Kind' : 'Kindern'}` : '',
      nochOffen > 0 ? `bei ${nochOffen} noch offen: Eltern informieren` : '',
    ].filter(Boolean).join(' · ')
  // §397 In der Akte weiß der Knopf nichts über den Inhalt — er sagt, was dahinter liegt.
  const kurz = kindId ? 'Alles, was für dieses Kind festgehalten ist — auch Zurückgezogenes' : unterzeile

  return (
    <>
      <button type="button" onClick={oeffnen} data-kita="verbandbuch-oeffnen" data-heute={heute} data-offen={nochOffen}
        className="w-full min-h-[44px] bg-white rounded-2xl border border-gray-100 px-4 py-2.5 flex items-center gap-2.5 text-left">
        <BriefcaseMedical size={17} className={`shrink-0 ${nochOffen > 0 ? 'text-amber-700' : 'text-teal-700'}`} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-navy">Verbandbuch</span>
          <span className={`block text-xs ${nochOffen > 0 ? 'font-semibold text-amber-900' : 'text-gray-600'}`} data-kita="verbandbuch-kurz">{kurz}</span>
        </span>
      </button>

      <Modal open={offen} onClose={schliessen} title={kindId ? 'Verbandbuch des Kindes' : 'Verbandbuch der Gruppe'} size="lg">
        <div className="space-y-4" data-kita="verbandbuch">
          {laedt && <p className="text-sm text-gray-500" data-kita="verbandbuch-laedt">Das Verbandbuch wird geladen …</p>}

          {fehler && (
            <div className="space-y-2">
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="verbandbuch-fehler" role="alert">{fehler}</p>
              <Button variant="ghost" className="w-full h-11 border border-gray-200" onClick={() => void laden()}>Noch einmal laden</Button>
            </div>
          )}

          {stand && (
            <>
              <div className="flex items-start gap-3">
                <p className="text-xs text-gray-600 min-w-0 flex-1" data-kita="verbandbuch-erklaerung">
                  {kindId
                    ? 'Alle Einträge zu diesem Kind, die neuesten zuerst — bis sie mit dem Ablauf des fünften Jahres gelöscht werden. Jedes Öffnen steht im Zugriffsprotokoll.'
                    : 'Hier steht, was heute festgehalten wurde — und, bis zu sieben Tage zurück, wobei noch offen ist, dass die Eltern es erfahren. Alles Weitere sieht die Leitung. Jedes Öffnen steht im Zugriffsprotokoll.'}
                </p>
                <button type="button" onClick={() => void laden()} aria-label="Verbandbuch neu laden" data-kita="verbandbuch-neu" disabled={arbeitet}
                  className="shrink-0 w-11 h-11 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600">
                  <RefreshCw size={16} />
                </button>
              </div>

              {stand.eintraege.length === 0 && (
                <p className="text-sm text-gray-600" data-kita="verbandbuch-leer">
                  {kindId ? 'Für dieses Kind ist nichts festgehalten.' : (
                    <>
                      Heute ist für diese Gruppe nichts festgehalten, und aus den letzten Tagen ist nichts offen. Festgehalten
                      wird im Blatt des Kindes: &bdquo;Erste Hilfe festhalten&ldquo;.
                    </>
                  )}
                </p>
              )}

              {stand.eintraege.map(e => (
                <section key={e.id} className={`rounded-2xl border p-3.5 space-y-2.5 ${e.zurueckgezogen ? 'border-gray-200 bg-gray-50' : 'border-gray-200'}`}
                  data-kita="verbandbuch-eintrag" data-eintrag={e.id} data-kind={e.kindId} data-zurueckgezogen={e.zurueckgezogen ? '1' : undefined}>
                  <div>
                    <h3 className="font-semibold text-navy break-words" data-kita="verbandbuch-kind">{e.kind}</h3>
                    <p className="text-xs text-gray-600" data-kita="verbandbuch-wann">
                      {e.datum === stand.heute ? 'Heute' : `Am ${tagKurz(e.datum)}`}, {e.um} Uhr · eingetragen von {e.eingetragenVon}
                      {e.nachgetragen ? ` (nachgetragen am ${tagUndZeit(e.eingetragenAm)} Uhr)` : `, ${uhrzeit(e.eingetragenAm)} Uhr`}
                    </p>
                  </div>

                  {e.zurueckgezogen ? (
                    <p className="text-sm text-gray-700" data-kita="verbandbuch-zurueckgezogen">
                      <span className="font-semibold">Zurückgezogen</span> von {e.zurueckgezogen.von}, {tagUndZeit(e.zurueckgezogen.am)} Uhr.
                      Der Inhalt ist gelöscht.
                      {/* Die Begründung in ihrer eigenen Zeile: Sie endet meist selbst mit einem Punkt — dahinter noch
                          einer („… eingetragen.“. Der Inhalt …") stand in der ersten Fassung da, gesehen auf dem Bild. */}
                      {e.zurueckgezogen.grund && <span className="block mt-1">Begründung: &bdquo;{e.zurueckgezogen.grund}&ldquo;</span>}
                    </p>
                  ) : e.inhalt === null ? (
                    <p className="text-sm text-red-700" data-kita="verbandbuch-unlesbar">Der Inhalt dieses Eintrags lässt sich nicht lesen. Bitte der Leitung Bescheid sagen.</p>
                  ) : (
                    <dl className="text-sm text-navy space-y-1" data-kita="verbandbuch-inhalt">
                      {([
                        ['Wo', e.inhalt.ort], ['Was geschah', e.inhalt.hergang], ['Verletzung', e.inhalt.verletzung],
                        ['Erste Hilfe', `${e.inhalt.ersteHilfe} (${e.inhalt.hilfeUm} Uhr, ${e.inhalt.ersthelfer})`],
                        ...(e.inhalt.zeugen ? [['Gesehen hat es', e.inhalt.zeugen]] : []),
                        ['Ärztliche Behandlung nötig', e.inhalt.arzt ? 'ja' : 'nein'],
                      ] as [string, string][]).map(([name, wert]) => (
                        <div key={name} className="flex gap-2">
                          <dt className="shrink-0 w-28 text-xs text-gray-500 pt-0.5">{name}</dt>
                          <dd className="min-w-0 flex-1 break-words whitespace-pre-line">{wert}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {e.nachtraege.length > 0 && (
                    <ul className="space-y-1" data-kita="verbandbuch-nachtraege">
                      {e.nachtraege.map(n => (
                        <li key={n.id} className="text-sm text-navy rounded-xl bg-gray-50 px-3 py-2 break-words">
                          {n.text ?? '(nicht lesbar)'} <span className="text-xs text-gray-500">— {n.von}, {tagUndZeit(n.am)} Uhr</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {!e.zurueckgezogen && (
                    <>
                      {e.elternInformiert ? (
                        <p className="text-xs font-semibold text-teal-800" data-kita="verbandbuch-informiert-am">
                          Eltern informiert — festgehalten von {e.elternInformiert.von}, {tagUndZeit(e.elternInformiert.am)} Uhr
                        </p>
                      ) : (
                        <Button variant="ghost" className="w-full h-11 border border-amber-300 text-amber-900" disabled={arbeitet}
                          onClick={() => void handeln(e.id, `/api/kita/vorfaelle/${e.id}`, { elternInformiert: true })} data-kita="verbandbuch-informiert">
                          Die Eltern sind informiert
                        </Button>
                      )}

                      <div className="flex gap-2">
                        <input name="nachtrag" value={nachtrag[e.id] ?? ''} onChange={ev => setNachtrag(n => ({ ...n, [e.id]: ev.target.value }))}
                          maxLength={VORFALL.laenge.nachtrag} placeholder="Nachtrag …" autoComplete="off" aria-label={`Nachtrag zu ${e.kind}`}
                          className={`${FELD} min-h-[44px] min-w-0 flex-1`} />
                        <Button variant="ghost" className="h-11 border border-gray-200 shrink-0" disabled={arbeitet}
                          onClick={() => void nachtragen(e)} data-kita="verbandbuch-nachtragen">
                          Nachtragen
                        </Button>
                      </div>

                      {e.zurueckziehbar && (zurueck === e.id ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2" data-kita="verbandbuch-rueckzug">
                          <p className="text-xs text-red-900">
                            Zurückziehen löscht den Inhalt und die Nachträge. Stehen bleibt, dass es den Eintrag gab, wer ihn
                            zurückgezogen hat — und warum:
                          </p>
                          <input name="grund" value={grund} onChange={ev => setGrund(ev.target.value)} maxLength={VORFALL.laenge.rueckzugGrund}
                            placeholder="z. B. beim falschen Kind eingetragen" autoComplete="off" aria-label="Begründung"
                            className={`${FELD} min-h-[44px]`} />
                          <div className="flex gap-2">
                            <Button className="flex-1 h-11 bg-red-700 hover:bg-red-800" disabled={arbeitet} onClick={() => void zurueckziehen(e)}
                              data-kita="verbandbuch-rueckzug-senden">
                              Eintrag zurückziehen
                            </Button>
                            <Button variant="ghost" className="h-11 border border-gray-200" disabled={arbeitet}
                              onClick={() => { setZurueck(null); setGrund(''); setMeldung(null) }}>
                              Doch nicht
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <button type="button" className="min-h-[44px] text-xs font-semibold text-gray-600 underline" disabled={arbeitet}
                          onClick={() => { setZurueck(e.id); setGrund(''); setMeldung(null) }} data-kita="verbandbuch-zurueckziehen">
                          Falsches Kind oder doppelt? Eintrag zurückziehen …
                        </button>
                      ))}
                    </>
                  )}

                  {meldung?.id === e.id && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" role="alert" data-kita="verbandbuch-meldung">
                      {meldung.text}
                    </p>
                  )}
                </section>
              ))}
            </>
          )}

          <Button variant="ghost" className="w-full h-12 border border-gray-200" onClick={schliessen} data-kita="verbandbuch-schliessen">Schließen</Button>
        </div>
      </Modal>
    </>
  )
}
