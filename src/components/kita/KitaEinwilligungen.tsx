'use client'

import { useCallback, useEffect, useState } from 'react'
import { FileSignature, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import {
  EINWILLIGUNG_TEXT_MAX, EINWILLIGUNG_TITEL_MAX, einwilligungInWorten, standInWorten,
  type Antwort, type Stand,
} from '@/lib/kita/einwilligung'

/**
 * §367 Die Einwilligungen — die Seite der Leitung.
 *
 * WAS HIER GESCHIEHT
 * Die Leitung legt an, WORIN die Eltern einwilligen sollen („Fotos im
 * Gruppenraum"), und sieht je Kind, was gilt und wer was geantwortet hat.
 * Antworten kann hier niemand: Ein Ja gibt es nur von einem Menschen, der
 * sorgeberechtigt ist — mit seinem Namen und seinem Kennwort (§366).
 * Deshalb hat diese Seite, anders als die der Abstimmungen, keinen Knopf
 * „für das Kind eintragen".
 *
 * WER SIE SIEHT
 * Nur die Leitung und der Träger. Die Fachkraft bekommt diesen Reiter nicht
 * und käme an seinen Schnittstellen auch nicht vorbei (403).
 *
 * DIE LISTE ZÄHLT, DIE KINDER ÖFFNET MAN
 * In der Liste stehen Zahlen; sie zu laden steht nicht im Zugriffsprotokoll.
 * „Kinder ansehen" schon, bei jedem Laden — dort stehen die Namen der Kinder
 * und ihrer Eltern. Deshalb lädt der Filter über den Kindern nichts nach: Er
 * blättert in dem, was einmal geladen ist.
 *
 * DIE MASKE SCHICKT NUR, WAS GEÄNDERT WURDE
 * Der Server ergänzt den Rest aus der Zeile, wie sie unter seiner Sperre
 * steht (`themaAendern`). Schickte die Maske immer Titel UND Text, brächte
 * sie den Text so mit, wie er beim ÖFFNEN der Maske war: Hat ihn inzwischen
 * jemand anders gebessert, wäre die Besserung wieder weg — obwohl hier nur
 * der Titel angefasst wurde. Genau dafür ist der Server feldweise gebaut;
 * eine Maske, die alles schickt, machte das zunichte.
 *
 * §369 „DIE GRUPPE SIEHT, OB EINGEWILLIGT IST"
 * Bis §369 bot diese Seite den Haken nicht an: Der Server konnte ihn
 * speichern, aber die Ansicht für die Fachkräfte gab es nicht — er hätte
 * etwas versprochen, das nichts bewirkt. Jetzt gibt es sie
 * (`Gruppeneinwilligungen.tsx`), und mit ihr den Haken: in der Maske, und
 * als eigenen Knopf an jedem offenen Thema. Den Knopf braucht es, weil
 * „Bearbeiten" mit der ersten Antwort verschwindet — die Freigabe für die
 * Gruppe aber lässt sich immer ändern; an ihr hängt kein Ja. Freigeben
 * fragt vorher (danach sehen es mehr Menschen), zurücknehmen nicht.
 */

interface Zahlen { ja: number; nein: number; offen: number }
interface Zeile {
  id: string
  locationId: string
  titel: string
  text: string
  beendetAm: string | null
  createdAt: string
  /** §369 Sehen die Fachkräfte in ihrer Tagesliste, ob für ein Kind eingewilligt ist? */
  fuerGruppe: boolean
  /** Wie viele Antworten es gibt — ab der ersten stehen Titel und Text fest. */
  antworten: number
  /** `null` bei einem beendeten Thema: Darauf stützt sich niemand mehr. */
  zahlen: Zahlen | null
}
interface Daten {
  heute: string
  standorte: { id: string; name: string }[]
  themen: Zeile[]
}
interface Kindzeile {
  kindId: string
  vorname: string
  nachname: string
  gruppe: string | null
  stand: Stand | 'beendet'
  antworten: { name: string | null; antwort: Antwort; widerruf: boolean; am: string }[]
  ohneAntwort: { name: string | null; zugang: boolean }[]
}
interface Detail {
  thema: { id: string; locationId: string; titel: string; text: string; beendetAm: string | null; createdAt: string }
  zahlen: Zahlen | null
  kinder: Kindzeile[]
}
interface Maske {
  /** `null`: ein neues Thema. */
  id: string | null
  locationId: string
  titel: string
  text: string
  fuerGruppe: boolean
  /** Was beim Öffnen dastand — geschickt wird nur, was sich davon unterscheidet. */
  vorher: { titel: string; text: string; fuerGruppe: boolean } | null
}
type Filter = 'alle' | Stand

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
/** Mit Jahr: Eine Einwilligung gilt über Jahre — „12.03." sagte nicht, in welchem. */
/*
 * §386 In der Zeit von BERLIN, nicht in der des Geräts — wie das Gruppenbuch und die Karten der Gruppengeräte.
 * Hier stand kein `timeZone`: Auf einem Rechner in Deutschland ist das dasselbe; auf einem, dessen Uhr anders
 * steht, las man einen anderen Tag als auf der Karte daneben (gesehen im Bild einer Prüfung, deren Fenster in
 * fremder Zeit standen).
 */
const tag = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
const STAND_FARBE: Record<Stand | 'beendet', string> = {
  ja: 'bg-teal-50 text-teal-800',
  nein: 'bg-rose-50 text-rose-800',
  offen: 'bg-amber-50 text-amber-900',
  beendet: 'bg-gray-100 text-gray-600',
}
const FILTER: { id: Filter; text: string }[] = [
  { id: 'alle', text: 'Alle' }, { id: 'ja', text: 'Eingewilligt' },
  { id: 'nein', text: 'Nicht eingewilligt' }, { id: 'offen', text: 'Ohne Antwort' },
]

export function KitaEinwilligungen() {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [haus, setHaus] = useState('')
  const [maske, setMaske] = useState<Maske | null>(null)
  const [maskenfehler, setMaskenfehler] = useState('')
  const [rueckfrage, setRueckfrage] = useState('')
  const [sendet, setSendet] = useState(false)
  const [beenden, setBeenden] = useState<Zeile | null>(null)
  const [loeschen, setLoeschen] = useState<Zeile | null>(null)
  /** §369 Das Thema, das für die Gruppe freigegeben werden soll — die Rückfrage dazu ist offen. */
  const [freigeben, setFreigeben] = useState<Zeile | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [detailLaedt, setDetailLaedt] = useState(false)
  const [filter, setFilter] = useState<Filter>('alle')

  const laden = useCallback(async () => {
    const r = await anfrage('/api/kita/einwilligungen', 'GET')
    if (r.ok) { setD(r.body as Daten); setFehler('') }
    else setFehler(fehlertext(r.body, 'Die Einwilligungen konnten nicht geladen werden.'))
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="einwilligungen">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const mehrereHaeuser = d.standorte.length > 1
  const hausName = (id: string) => d.standorte.find(s => s.id === id)?.name ?? ''
  const zeilen = d.themen.filter(t => !haus || t.locationId === haus)

  // ── Die Maske ─────────────────────────────────────────────────────────────
  const neu = () => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({ id: null, locationId: haus || d.standorte[0]?.id || '', titel: '', text: '', fuerGruppe: false, vorher: null })
  }
  const bearbeiten = (t: Zeile) => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({
      id: t.id, locationId: t.locationId, titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe,
      vorher: { titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe },
    })
  }
  const feld = (name: 'titel' | 'text' | 'locationId', wert: string) => {
    // Jede Änderung nimmt die Rückfrage und die Fehlermeldung zurück: Beide galten der Eingabe, wie sie war.
    setRueckfrage(''); setMaskenfehler('')
    setMaske(m => (m ? { ...m, [name]: wert } : m))
  }
  const speichern = async (trotzdem: boolean) => {
    if (!maske) return
    const dennoch = trotzdem ? { trotzdem: true } : {}
    let r: Awaited<ReturnType<typeof anfrage>>
    if (maske.id && maske.vorher) {
      // Nur, was sich gegenüber dem Öffnen der Maske geändert hat — siehe oben, „Die Maske schickt nur …".
      const geaendert = {
        ...(maske.titel !== maske.vorher.titel ? { titel: maske.titel } : {}),
        ...(maske.text !== maske.vorher.text ? { text: maske.text } : {}),
        ...(maske.fuerGruppe !== maske.vorher.fuerGruppe ? { fuerGruppe: maske.fuerGruppe } : {}),
      }
      if (Object.keys(geaendert).length === 0) {
        setMaske(null); setRueckfrage('')
        showToast('Nichts geändert', 'success')
        return
      }
      setSendet(true); setMaskenfehler('')
      r = await anfrage(`/api/kita/einwilligungen/${maske.id}`, 'PATCH', { ...geaendert, ...dennoch })
    } else {
      setSendet(true); setMaskenfehler('')
      r = await anfrage('/api/kita/einwilligungen', 'POST', {
        locationId: maske.locationId, titel: maske.titel, text: maske.text, fuerGruppe: maske.fuerGruppe, ...dennoch,
      })
    }
    setSendet(false)
    if (!r.ok) {
      if (r.body.grund === 'name_im_text') {
        setRueckfrage(fehlertext(r.body, 'Im Thema steht der Name eines Kindes.'))
      } else {
        setRueckfrage('')
        setMaskenfehler(fehlertext(r.body, 'Das Thema konnte nicht gespeichert werden.'))
        // Hat inzwischen jemand geantwortet, ist es beendet oder gibt es das Thema nicht mehr, dann ist die
        // Liste hinter der Maske veraltet. Die Maske bleibt offen: Was getippt wurde, soll nicht verloren sein.
        if (r.status === 409 || r.status === 404) void laden()
      }
      return
    }
    // Der Server sagt, was sich geändert hat: Ein Leerzeichen am Ende ist für ihn keine Änderung.
    const nichts = !!maske.id && Array.isArray(r.body.geaendert) && r.body.geaendert.length === 0
    showToast(nichts ? 'Nichts geändert' : maske.id ? 'Thema geändert' : 'Thema angelegt', 'success')
    setMaske(null); setRueckfrage('')
    await laden()
  }

  const wirklichBeenden = async () => {
    if (!beenden) return
    const r = await anfrage(`/api/kita/einwilligungen/${beenden.id}`, 'PATCH', { aktion: 'beenden' })
    setBeenden(null)
    if (r.ok) showToast('Thema beendet', 'success')
    else showToast(fehlertext(r.body, 'Das Thema konnte nicht beendet werden.'), 'error')
    // Auch nach einem Nein des Servers: Dann stimmte die Liste nicht mehr (schon beendet, schon gelöscht).
    await laden()
  }
  /**
   * §369 Die Freigabe für die Gruppe umschalten — geschickt wird NUR dieses eine Feld (wie in der Maske: was
   * nicht mitgeht, bleibt). Der Server lässt es auch nach der ersten Antwort zu; bei einem beendeten Thema nicht.
   */
  const gruppeSchalten = async (t: Zeile, an: boolean) => {
    const r = await anfrage(`/api/kita/einwilligungen/${t.id}`, 'PATCH', { fuerGruppe: an })
    setFreigeben(null)
    if (r.ok) showToast(an ? 'Für die Gruppe freigegeben' : 'Die Gruppe sieht es nicht mehr', 'success')
    else showToast(fehlertext(r.body, 'Die Freigabe konnte nicht geändert werden.'), 'error')
    await laden()
  }
  const entfernen = async () => {
    if (!loeschen) return
    const r = await anfrage(`/api/kita/einwilligungen/${loeschen.id}`, 'DELETE')
    setLoeschen(null)
    if (r.ok) showToast('Thema gelöscht', 'success')
    else showToast(fehlertext(r.body, 'Das Thema konnte nicht gelöscht werden.'), 'error')
    // Auch nach einem Nein: Kam inzwischen eine Antwort, steht „Löschen" nach dem Laden nicht mehr da.
    await laden()
  }

  // ── Die Kinder zu einem Thema ─────────────────────────────────────────────
  const oeffnen = async (t: Zeile) => {
    setDetailLaedt(true)
    const r = await anfrage(`/api/kita/einwilligungen/${t.id}`, 'GET')
    setDetailLaedt(false)
    if (r.ok) { setFilter('alle'); setDetail(r.body as Detail) }
    else {
      showToast(fehlertext(r.body, 'Die Kinder konnten nicht geladen werden.'), 'error')
      if (r.status === 404) void laden()
    }
  }
  const schliessen = () => {
    setDetail(null)
    // Die Zahlen der Liste — sie zu laden steht nicht im Zugriffsprotokoll.
    void laden()
  }
  const gezeigt = detail ? detail.kinder.filter(k => filter === 'alle' || k.stand === filter) : []
  const anzahl = (f: Filter) => (detail?.zahlen
    ? f === 'alle' ? detail.kinder.length : detail.zahlen[f]
    : 0)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="einwilligungen">
      {/* Der Kopf bricht um: Am Telefon stand der Knopf zuerst NEBEN dem Satz und ließ ihm eine Spalte von drei
          Wörtern — zwanzig Zeilen hoch (gesehen auf dem Bild der Browser-Prüfung). Jetzt hat der Satz eine
          Mindestbreite, und der Knopf rückt darunter, wenn beides nicht nebeneinander passt. */}
      <div className="flex flex-wrap items-start gap-3">
        <FileSignature size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-[13rem] flex-1">
          <h2 className="font-bold text-navy">Einwilligungen</h2>
          <p className="text-sm text-gray-600 mt-1" data-kita="einwilligungen-wozu">
            Wozu Sie die Einwilligung der Eltern brauchen — etwa Fotos im Gruppenraum oder Sonnencreme. Die
            Eltern antworten in ihrem Zugang für jedes Kind; ein Ja geben sie mit ihrem Namen und ihrem
            Kennwort. Eintragen können Sie hier keine Antwort: Einwilligen kann nur, wer sorgeberechtigt ist.
          </p>
        </div>
        <Button size="sm" onClick={neu} data-kita="thema-neu" className="shrink-0">
          <Plus size={16} className="mr-1" /> Neues Thema
        </Button>
      </div>

      {mehrereHaeuser && (
        <Select id="einwilligungen-haus" aria-label="Haus" value={haus} containerClassName="w-full sm:w-60"
          onChange={e => setHaus(e.target.value)}>
          <option value="">Alle Häuser</option>
          {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}

      {fehler && <p className="text-sm text-red-700" role="alert">{fehler}</p>}

      {zeilen.length === 0
        ? (
          <p className="text-sm text-gray-500" data-kita="themen-leer">
            Noch kein Thema. Mit &bdquo;Neues Thema&ldquo; fragen Sie die Eltern nach ihrer Einwilligung — zum
            Beispiel, ob Fotos ihres Kindes im Gruppenraum hängen dürfen.
          </p>
        )
        : (
          <ul className="divide-y divide-gray-100" data-kita="themen-liste">
            {zeilen.map(t => (
              <li key={t.id} className="py-3 first:pt-0 last:pb-0" data-kita="thema-zeile" data-thema-id={t.id}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className={`font-semibold min-w-0 break-words ${t.beendetAm ? 'text-gray-500' : 'text-navy'}`}>{t.titel}</p>
                  <span data-kita="thema-stand"
                    className={`text-xs font-semibold rounded-full px-2 py-0.5 ${
                      t.beendetAm ? 'bg-gray-100 text-gray-600' : 'bg-teal-50 text-teal-800'}`}>
                    {t.beendetAm ? `beendet am ${tag(t.beendetAm)}` : `wird gefragt seit ${tag(t.createdAt)}`}
                  </span>
                </div>
                {mehrereHaeuser && !haus && <p className="text-sm text-gray-600 mt-0.5">{hausName(t.locationId)}</p>}
                {/* §369 Nur bei einem offenen Thema: Ein beendetes zeigt der Gruppe niemand mehr. */}
                {!t.beendetAm && t.fuerGruppe && (
                  <p className="text-xs font-semibold text-teal-800 mt-0.5" data-kita="thema-gruppe">Die Gruppe sieht, ob eingewilligt ist.</p>
                )}
                <p className="text-sm text-gray-600 mt-0.5 line-clamp-2 break-words" data-kita="thema-text">{t.text}</p>
                <p className="text-sm text-gray-800 mt-0.5" data-kita="thema-zahlen">
                  {t.zahlen
                    ? (
                      <>
                        <span className="font-semibold">{t.zahlen.ja}</span> eingewilligt ·{' '}
                        <span className="font-semibold">{t.zahlen.nein}</span> nicht eingewilligt ·{' '}
                        <span className="font-semibold">{t.zahlen.offen}</span> ohne Antwort
                      </>
                    )
                    : (
                      <span className="text-gray-500">
                        Gilt für kein Kind mehr als eingewilligt.{' '}
                        {t.antworten === 0
                          ? 'Geantwortet hatte niemand.'
                          : t.antworten === 1 ? 'Eine Antwort bleibt als Nachweis.' : `${t.antworten} Antworten bleiben als Nachweis.`}
                      </span>
                    )}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                  <button type="button" className={`${knopf} text-teal-700`} data-kita="thema-kinder"
                    disabled={detailLaedt} onClick={() => void oeffnen(t)}>
                    Kinder ansehen
                  </button>
                  {/* Mit der ersten Antwort stehen Titel und Text fest — dann gibt es hier nichts mehr zu ändern. */}
                  {!t.beendetAm && t.antworten === 0 && (
                    <button type="button" className={`${knopf} text-teal-700`} data-kita="thema-bearbeiten"
                      onClick={() => bearbeiten(t)}>
                      Bearbeiten
                    </button>
                  )}
                  {/* §369 Auch nach der ersten Antwort: An der Freigabe hängt kein Ja. Freigeben fragt vorher. */}
                  {!t.beendetAm && (
                    <button type="button" className={`${knopf} text-teal-700`} data-kita="thema-gruppe-schalten"
                      onClick={() => (t.fuerGruppe ? void gruppeSchalten(t, false) : setFreigeben(t))}>
                      {t.fuerGruppe ? 'Der Gruppe nicht mehr zeigen' : 'Für die Gruppe freigeben'}
                    </button>
                  )}
                  {!t.beendetAm && (
                    <button type="button" className={`${knopf} text-rose-700`} data-kita="thema-beenden"
                      onClick={() => setBeenden(t)}>
                      Beenden
                    </button>
                  )}
                  {/* Löschen nur ohne Antworten: Antworten sind Nachweise der Eltern und folgen ihrer eigenen Frist. */}
                  {t.antworten === 0 && (
                    <button type="button" className={`${knopf} text-rose-700`} data-kita="thema-loeschen"
                      onClick={() => setLoeschen(t)}>
                      Löschen
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

      {/* ── Anlegen und Ändern ─────────────────────────────────────────────── */}
      <Modal
        open={!!maske} onClose={() => setMaske(null)} size="lg" schliesstAmRand={false}
        title={maske?.id ? 'Thema ändern' : 'Neues Thema'}
      >
        {maske && (
          <form className="space-y-4" data-kita="thema-maske"
            onSubmit={e => { e.preventDefault(); void speichern(false) }}>
            {mehrereHaeuser && (
              maske.id
                // Das Haus eines Themas ändert sich nicht — seine Antworten hingen sonst an einem anderen.
                ? <p className="text-sm text-gray-600">Haus: <span className="font-semibold text-navy">{hausName(maske.locationId)}</span></p>
                : (
                  <Select id="thema-haus" label="Haus" value={maske.locationId}
                    onChange={e => feld('locationId', e.target.value)}>
                    {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                )
            )}
            <Input id="thema-titel" label="Titel" value={maske.titel} maxLength={EINWILLIGUNG_TITEL_MAX} required
              placeholder="z. B. Fotos im Gruppenraum" onChange={e => feld('titel', e.target.value)} />
            <Textarea id="thema-text" label="Worin die Eltern einwilligen" value={maske.text} rows={7} required
              maxLength={EINWILLIGUNG_TEXT_MAX}
              hint="Der Wortlaut, unter den die Eltern ihren Namen setzen. Nichts über ein einzelnes Kind — den Text lesen alle Eltern des Hauses."
              onChange={e => feld('text', e.target.value)} />
            {/* §369 Der Haken — seit es die Ansicht der Gruppe gibt. */}
            <label className="flex items-start gap-2.5 text-sm text-navy" data-kita="thema-gruppe-feld">
              <input type="checkbox" id="thema-gruppe" className="mt-0.5 h-5 w-5 shrink-0 rounded border-gray-300" checked={maske.fuerGruppe}
                onChange={e => {
                  const an = e.target.checked
                  setRueckfrage(''); setMaskenfehler('')
                  setMaske(m => (m ? { ...m, fuerGruppe: an } : m))
                }} />
              <span>
                <span className="font-semibold">Die Gruppe sieht, ob eingewilligt ist</span>
                <span className="block text-xs text-gray-600">
                  Die Fachkräfte sehen dann in ihrer Tagesliste je Kind Ja oder Nein — nicht, wer geantwortet hat. Jedes
                  Öffnen steht im Zugriffsprotokoll. Das lässt sich jederzeit ändern, auch nach der ersten Antwort.
                </span>
              </span>
            </label>
            <p className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2" data-kita="thema-hinweis">
              Sobald jemand geantwortet hat, stehen Titel und Text fest. Wer dann etwas anderes fragen will,
              beendet das Thema und legt ein neues an. Für ein Kind gilt &bdquo;eingewilligt&ldquo;, wenn mindestens
              ein sorgeberechtigter Elternteil Ja gesagt hat und keiner Nein — widerrufen kann jeder jederzeit.
            </p>

            {maskenfehler && <p className="text-sm text-red-700" role="alert" data-kita="thema-fehler">{maskenfehler}</p>}
            {rueckfrage && (
              <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2"
                role="alert" data-kita="thema-rueckfrage">
                <p>{rueckfrage}</p>
                <Button type="button" size="sm" variant="secondary" disabled={sendet}
                  data-kita="thema-trotzdem" onClick={() => void speichern(true)}>
                  Trotzdem speichern
                </Button>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setMaske(null)}>Abbrechen</Button>
              <Button type="submit" loading={sendet} data-kita="thema-speichern">
                {maske.id ? 'Änderung speichern' : 'Thema anlegen'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Die Kinder zu einem Thema ──────────────────────────────────────── */}
      <Modal open={!!detail} onClose={schliessen} size="lg" title={detail?.thema.titel ?? ''}>
        {detail && (
          <div className="space-y-5" data-kita="thema-detail">
            <div>
              <p className="text-sm text-gray-600" data-kita="detail-stand">
                {detail.thema.beendetAm
                  ? `Beendet am ${tag(detail.thema.beendetAm)} — es gilt für kein Kind mehr als eingewilligt. Die Antworten stehen als das da, was galt, solange gefragt wurde.`
                  : `Wird gefragt seit ${tag(detail.thema.createdAt)}. Eingewilligt ist, wenn mindestens ein sorgeberechtigter Elternteil Ja gesagt hat und keiner Nein.`}
              </p>
              <p className="text-xs font-semibold text-gray-600 mt-2">Das lesen die Eltern</p>
              <p className="text-sm text-gray-800 mt-0.5 whitespace-pre-line break-words rounded-lg bg-gray-50 border border-gray-100 px-3 py-2"
                data-kita="detail-text">
                {detail.thema.text}
              </p>
            </div>

            {detail.zahlen && detail.kinder.length > 0 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Kinder nach Stand" data-kita="detail-filter">
                {FILTER.map(f => (
                  <button key={f.id} type="button" aria-pressed={filter === f.id} data-filter={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`text-sm font-semibold rounded-full px-3 py-1 border transition-colors ${
                      filter === f.id ? 'bg-navy text-white border-navy' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'}`}>
                    {f.text} <span className="tabular-nums">{anzahl(f.id)}</span>
                  </button>
                ))}
              </div>
            )}

            {detail.kinder.length === 0
              ? <p className="text-sm text-gray-500" data-kita="detail-leer">In diesem Haus wird im Augenblick kein Kind betreut.</p>
              : gezeigt.length === 0
                ? <p className="text-sm text-gray-500" data-kita="detail-leer">Kein Kind mit diesem Stand.</p>
                : (
                  <ul className="divide-y divide-gray-100">
                    {gezeigt.map(k => (
                      <li key={k.kindId} className="py-2.5" data-kita="kindzeile" data-kind={k.kindId}>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <p className="font-semibold text-navy">{k.nachname}, {k.vorname}</p>
                          {k.gruppe && <span className="text-xs text-gray-500">{k.gruppe}</span>}
                          <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${STAND_FARBE[k.stand]}`} data-kita="kind-stand">
                            {k.stand === 'beendet' ? 'beendet' : standInWorten(k.stand)}
                          </span>
                        </div>
                        <ul className="mt-1 space-y-0.5 text-sm">
                          {k.antworten.map((a, i) => (
                            <li key={`a${i}`} className="text-gray-800" data-kita="kind-antwort">
                              <span className="font-semibold">{a.name ?? 'Ein Elternteil'}</span>: {einwilligungInWorten(a.antwort, a.widerruf)}
                              <span className="text-gray-500"> · {zeitpunkt(a.am)}</span>
                            </li>
                          ))}
                          {/* Wer noch antworten könnte und wer nicht, steht nur bei einem OFFENEN Thema: Bei einem
                              beendeten kann niemand mehr antworten — „kann hier nicht antworten" stand dort zuerst
                              auch und sagte etwas, das für alle gilt (gesehen auf dem Bild der Browser-Prüfung). */}
                          {!detail.thema.beendetAm && k.ohneAntwort.map((o, i) => (
                            <li key={`o${i}`} className="text-gray-600" data-kita="kind-ohne-antwort">
                              <span className="font-semibold">{o.name ?? 'Ein Elternteil'}</span>:{' '}
                              {o.zugang
                                ? 'noch keine Antwort'
                                : 'hat keinen Zugang für Eltern — kann hier nicht antworten'}
                            </li>
                          ))}
                          {!detail.thema.beendetAm && k.antworten.length === 0 && k.ohneAntwort.length === 0 && (
                            <li className="text-gray-600" data-kita="kind-niemand">
                              Für dieses Kind ist niemand als sorgeberechtigt eingetragen — es kann niemand antworten.
                            </li>
                          )}
                          {detail.thema.beendetAm && k.antworten.length === 0 && (
                            <li className="text-gray-600" data-kita="kind-keine">Keine Antwort, solange gefragt wurde.</li>
                          )}
                        </ul>
                      </li>
                    ))}
                  </ul>
                )}

            <div className="flex justify-end">
              <Button type="button" variant="ghost" onClick={schliessen}>Schließen</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!beenden} onClose={() => setBeenden(null)} onConfirm={() => void wirklichBeenden()}
        title="Thema beenden?" confirmLabel="Beenden" danger
        message={beenden
          ? `Zu „${beenden.titel}“ wird dann nicht mehr gefragt, und für kein Kind gilt mehr „eingewilligt“. Die Antworten bleiben als Nachweis. Zurück geht das nicht — wer wieder fragen will, legt ein neues Thema an.`
          : ''}
      />
      <ConfirmDialog
        open={!!freigeben} onClose={() => setFreigeben(null)} onConfirm={() => { if (freigeben) void gruppeSchalten(freigeben, true) }}
        title="Für die Gruppe freigeben?" confirmLabel="Freigeben" danger={false}
        message={freigeben
          ? `Die Fachkräfte sehen dann in ihrer Tagesliste, für welches Kind zu „${freigeben.titel}“ eingewilligt ist — Ja oder Nein, nicht wer geantwortet hat. Jedes Öffnen steht im Zugriffsprotokoll. Zurücknehmen können Sie das jederzeit.`
          : ''}
      />
      <ConfirmDialog
        open={!!loeschen} onClose={() => setLoeschen(null)} onConfirm={() => void entfernen()}
        title="Thema löschen?" confirmLabel="Löschen" danger
        message={loeschen ? `„${loeschen.titel}“ verschwindet — auch bei den Eltern. Geantwortet hat darauf noch niemand.` : ''}
      />
    </div>
  )
}
