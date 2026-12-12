'use client'

import { useCallback, useEffect, useState } from 'react'
import { ListChecks, Loader2, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import {
  ABSTIMMUNG, FRAGEARTEN, FRAGEART_TEXT, auszaehlen, gestellteFragen, neueKennung,
  type Antwort, type Auszaehlung, type Frage, type Frageart,
} from '@/lib/kita/abstimmung'
import { tagPlus } from '@/lib/kita/termine'
import { Antwortfelder, AntwortInWorten, tagInWorten } from './Abstimmungsantwort'
import { ElternpostHaken } from './ElternpostHaken'
import { postAus, postInWorten, POST_MELDUNG_MS } from '@/lib/kita/elternnachricht'

/**
 * §349 Die Abstimmungen — die Seite der Leitung.
 *
 * WAS HIER GESCHIEHT
 * Die Leitung fragt die Eltern eines Hauses oder einzelner Gruppen etwas zum
 * Ankreuzen, sieht je Kind die Antwort und die Auszählung, und trägt für ein
 * Kind ein, was ihr an der Tür gesagt wurde.
 *
 * WER SIE SIEHT
 * Nur die Leitung und der Träger. Die Fachkraft bekommt diesen Reiter nicht —
 * und käme an seinen Schnittstellen auch nicht vorbei (403): In einer Antwort
 * steht etwas über ein Kind.
 *
 * DIE LISTE ZÄHLT, DIE ANTWORTEN ÖFFNET MAN
 * In der Liste stehen nur Zahlen; sie zu laden steht nicht im
 * Zugriffsprotokoll. „Antworten ansehen" schon — bei jedem Laden. Deshalb
 * lädt diese Datei die Antworten EINMAL je Öffnen und rechnet danach selbst
 * weiter, wenn die Leitung etwas einträgt: mit `auszaehlen`, derselben
 * Rechnung wie am Server. Ein Nachladen nach jedem Eintrag schriebe für zehn
 * Zettel von der Tür elf Zeilen ins Protokoll.
 */

interface Zeile {
  id: string
  locationId: string
  titel: string
  beschreibung: string | null
  bisTag: string
  offen: boolean
  ganzesHaus: boolean
  unitIds: string[]
  gruppen: { id: string; name: string }[]
  fragen: Frage[]
  betroffen: number
  beantwortet: number
  antworten: number
}
interface Daten {
  heute: string
  standorte: { id: string; name: string }[]
  gruppen: { id: string; name: string; locationId: string }[]
  abstimmungen: Zeile[]
}
interface Antwortzeile {
  kindId: string
  vorname: string
  nachname: string
  gruppe: string | null
  betroffen: boolean
  antwort: Antwort | null
  quelle: string | null
  am: string | null
}
interface Detail {
  abstimmung: {
    id: string; titel: string; beschreibung: string | null; bisTag: string; offen: boolean
    ganzesHaus: boolean; gruppen: { id: string; name: string }[]; fragen: Frage[]
  }
  zeilen: Antwortzeile[]
  auszaehlung: Auszaehlung[]
  betroffen: number
  beantwortet: number
}
interface Maske {
  /** `null`: eine neue Abstimmung. */
  id: string | null
  locationId: string
  titel: string
  beschreibung: string
  bisTag: string
  unitIds: string[]
  fragen: Frage[]
  /** Wie viele Antworten schon vorliegen — ab der ersten stehen Fragen und Gruppen fest. */
  antworten: number
  /** War sie beim Öffnen der Maske schon beendet? */
  beendet: boolean
  /** §354 Der Haken „Eltern eine E-Mail schicken" — nur bei einer NEUEN Abstimmung, von Haus aus aus. */
  benachrichtigen: boolean
}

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
/** Eine neue Frage: Ja und Nein stehen schon da — das ist die häufigste, und überschrieben ist schnell. */
const neueFrage = (): Frage => ({
  id: neueKennung(), text: '', art: 'eine', pflicht: true,
  optionen: [{ id: neueKennung(), text: 'Ja' }, { id: neueKennung(), text: 'Nein' }], wenn: null,
})
/*
 * §386 In der Zeit von BERLIN, nicht in der des Geräts — wie das Gruppenbuch und die Karten der Gruppengeräte.
 * Hier stand kein `timeZone`: Auf einem Rechner in Deutschland ist das dasselbe; auf einem, dessen Uhr anders
 * steht, las man einen anderen Tag als auf der Karte daneben (gesehen im Bild einer Prüfung, deren Fenster in
 * fremder Zeit standen).
 */
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})

export function KitaAbstimmungen() {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [haus, setHaus] = useState('')
  const [maske, setMaske] = useState<Maske | null>(null)
  const [maskenfehler, setMaskenfehler] = useState('')
  const [rueckfrage, setRueckfrage] = useState('')
  const [sendet, setSendet] = useState(false)
  const [loeschen, setLoeschen] = useState<Zeile | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [detailLaedt, setDetailLaedt] = useState(false)
  /** Für welches Kind gerade eingetragen wird — und was bisher angekreuzt ist. */
  const [eintrag, setEintrag] = useState<{ kindId: string; antwort: Antwort } | null>(null)
  const [eintragfehler, setEintragfehler] = useState('')
  /**
   * Bei welchem Kind gerade gefragt wird, ob die Antwort wirklich weg soll. In der ZEILE, nicht in einem
   * zweiten Dialog über dem ersten: Ein Klick daneben schlösse sonst beide, und zurückholen lässt sich
   * eine Antwort der Eltern nicht — sie erfahren nicht einmal, dass sie fehlt.
   */
  const [weg, setWeg] = useState<string | null>(null)

  const laden = useCallback(async () => {
    const r = await anfrage('/api/kita/abstimmungen', 'GET')
    if (r.ok) { setD(r.body as Daten); setFehler('') }
    else setFehler(fehlertext(r.body, 'Die Abstimmungen konnten nicht geladen werden.'))
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="abstimmungen">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const mehrereHaeuser = d.standorte.length > 1
  const hausName = (id: string) => d.standorte.find(s => s.id === id)?.name ?? ''
  const zeilen = d.abstimmungen.filter(a => !haus || a.locationId === haus)

  // ── Die Maske ─────────────────────────────────────────────────────────────
  const neu = () => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({
      id: null, locationId: haus || d.standorte[0]?.id || '', titel: '', beschreibung: '',
      bisTag: tagPlus(d.heute, 14), unitIds: [], fragen: [neueFrage()], antworten: 0, beendet: false,
      benachrichtigen: false,
    })
  }
  const bearbeiten = (a: Zeile) => {
    setMaskenfehler(''); setRueckfrage('')
    setMaske({
      id: a.id, locationId: a.locationId, titel: a.titel, beschreibung: a.beschreibung ?? '', bisTag: a.bisTag,
      // ALLE Gruppen, auch eine inzwischen aufgelöste: Fiele sie hier weg, machte das Speichern aus einer
      // Abstimmung für eine Gruppe stillschweigend eine für das ganze Haus.
      unitIds: a.unitIds, fragen: a.fragen, antworten: a.antworten, beendet: !a.offen,
      benachrichtigen: false,
    })
  }
  const feld = <K extends keyof Maske>(name: K, wert: Maske[K]) => {
    // Jede Änderung nimmt die Rückfrage und die Fehlermeldung zurück: Beide galten der Eingabe, wie sie war.
    // Zuerst blieb die Meldung bis zum nächsten Speichern stehen — unter einem längst berichtigten Titel stand
    // dann weiter, er sei zu kurz (gesehen auf dem Bild der Browser-Prüfung).
    setRueckfrage(''); setMaskenfehler('')
    setMaske(m => (m ? { ...m, [name]: wert } : m))
  }
  const frageAendern = (id: string, teil: Partial<Frage>) => {
    if (!maske) return
    feld('fragen', maske.fragen.map(f => (f.id === id ? { ...f, ...teil } : f)))
  }
  /** Fällt eine Frage oder eine Möglichkeit weg, fällt auch jede Bedingung weg, die an ihr hing. */
  const ohneVerwaiste = (fragen: Frage[]) => fragen.map((f, i) => {
    if (!f.wenn) return f
    const davor = fragen.slice(0, i).find(x => x.id === f.wenn!.frage)
    return davor && davor.optionen.some(o => o.id === f.wenn!.option) ? f : { ...f, wenn: null }
  })
  const frageEntfernen = (id: string) => {
    if (maske) feld('fragen', ohneVerwaiste(maske.fragen.filter(f => f.id !== id)))
  }
  const optionAendern = (f: Frage, optionId: string, text: string) =>
    frageAendern(f.id, { optionen: f.optionen.map(o => (o.id === optionId ? { ...o, text } : o)) })
  const optionEntfernen = (f: Frage, optionId: string) => {
    if (!maske) return
    feld('fragen', ohneVerwaiste(maske.fragen.map(x => (
      x.id === f.id ? { ...x, optionen: x.optionen.filter(o => o.id !== optionId) } : x))))
  }

  const speichern = async (trotzdem: boolean) => {
    if (!maske) return
    setSendet(true); setMaskenfehler('')
    const rumpf = {
      titel: maske.titel, beschreibung: maske.beschreibung, bisTag: maske.bisTag, unitIds: maske.unitIds,
      fragen: maske.fragen, ...(trotzdem ? { trotzdem: true } : {}),
    }
    const r = maske.id
      ? await anfrage(`/api/kita/abstimmungen/${maske.id}`, 'PATCH', rumpf)
      : await anfrage('/api/kita/abstimmungen', 'POST', {
        ...rumpf, locationId: maske.locationId, ...(maske.benachrichtigen ? { benachrichtigen: true } : {}),
      })
    setSendet(false)
    if (!r.ok) {
      if (r.body.grund === 'name_im_text') {
        setRueckfrage(fehlertext(r.body, 'In der Abstimmung steht der Name eines Kindes.'))
      } else {
        setRueckfrage('')
        setMaskenfehler(fehlertext(r.body, 'Die Abstimmung konnte nicht gespeichert werden.'))
      }
      return
    }
    // §354 Was aus der E-Mail geworden ist, steht im selben Satz — auch, wenn niemand eine bekam.
    const post = postInWorten(postAus(r.body.nachricht))
    showToast(`${maske.id ? 'Abstimmung geändert' : 'Abstimmung angelegt'}${post.text ? `. ${post.text}` : ''}`, post.gut ? 'success' : 'error', post.text ? POST_MELDUNG_MS : undefined)
    setMaske(null); setRueckfrage('')
    await laden()
  }
  const entfernen = async () => {
    if (!loeschen) return
    const r = await anfrage(`/api/kita/abstimmungen/${loeschen.id}`, 'DELETE')
    setLoeschen(null)
    if (r.ok) { showToast('Abstimmung gelöscht', 'success'); await laden() }
    else showToast(fehlertext(r.body, 'Die Abstimmung konnte nicht gelöscht werden.'), 'error')
  }

  // ── Die Antworten ─────────────────────────────────────────────────────────
  const oeffnen = async (a: Zeile) => {
    setDetailLaedt(true); setEintrag(null); setEintragfehler(''); setWeg(null)
    const r = await anfrage(`/api/kita/abstimmungen/${a.id}`, 'GET')
    setDetailLaedt(false)
    if (r.ok) setDetail(r.body as Detail)
    else showToast(fehlertext(r.body, 'Die Antworten konnten nicht geladen werden.'), 'error')
  }
  const schliessen = () => {
    setDetail(null); setEintrag(null); setEintragfehler(''); setWeg(null)
    // Die Zahlen der Liste — sie zu laden steht nicht im Zugriffsprotokoll.
    void laden()
  }
  /** Was der Server gespeichert hat, in die geöffnete Liste übernehmen und neu auszählen — ohne sie neu zu laden. */
  const uebernehmen = (kindId: string, antwort: Antwort | null) => {
    setDetail(dt => {
      if (!dt) return dt
      const neueZeilen = dt.zeilen
        .map(z => (z.kindId === kindId
          ? { ...z, antwort, quelle: antwort ? 'einrichtung' : null, am: antwort ? new Date().toISOString() : null }
          : z))
        // Wie am Server: Eine Zeile steht da, wenn die Abstimmung das Kind betrifft ODER eine Antwort vorliegt.
        .filter(z => z.betroffen || z.antwort)
      const gezaehlt = neueZeilen.filter(z => z.betroffen && z.antwort).map(z => z.antwort as Antwort)
      return {
        ...dt, zeilen: neueZeilen, auszaehlung: auszaehlen(dt.abstimmung.fragen, gezaehlt),
        betroffen: neueZeilen.filter(z => z.betroffen).length, beantwortet: gezaehlt.length,
      }
    })
  }
  const eintragen = async () => {
    if (!detail || !eintrag) return
    setSendet(true); setEintragfehler('')
    const r = await anfrage(`/api/kita/abstimmungen/${detail.abstimmung.id}/antwort`, 'PUT', {
      kindId: eintrag.kindId, antworten: gestellteFragen(detail.abstimmung.fragen, eintrag.antwort).wirksam,
    })
    setSendet(false)
    if (!r.ok) { setEintragfehler(fehlertext(r.body, 'Der Eintrag konnte nicht gespeichert werden.')); return }
    uebernehmen(eintrag.kindId, r.body.antwort as Antwort)
    setEintrag(null)
    showToast('Eingetragen', 'success')
  }
  const zuruecknehmen = async (z: Antwortzeile) => {
    if (!detail) return
    const r = await anfrage(`/api/kita/abstimmungen/${detail.abstimmung.id}/antwort`, 'PUT', { kindId: z.kindId, antworten: null })
    setWeg(null)
    if (!r.ok) { showToast(fehlertext(r.body, 'Das hat nicht geklappt.'), 'error'); return }
    uebernehmen(z.kindId, null)
    if (eintrag?.kindId === z.kindId) setEintrag(null)
    showToast('Antwort zurückgenommen', 'success')
  }

  const gruppenImHaus = maske ? d.gruppen.filter(g => g.locationId === maske.locationId) : []
  const fest = !!maske && maske.antworten > 0
  /** Angekreuzt, aber im Haus nicht mehr da: eine aufgelöste Gruppe. */
  const aufgeloest = maske ? maske.unitIds.filter(u => !gruppenImHaus.some(g => g.id === u)) : []

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="abstimmungen">
      <div className="flex items-start gap-3">
        <ListChecks size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Abstimmungen</h2>
          <p className="text-sm text-gray-600 mt-1">
            Fragen an die Eltern zum Ankreuzen — für das ganze Haus oder einzelne Gruppen. Je Kind gibt es eine
            Antwort. Sie sehen, wer geantwortet hat, und können für ein Kind eintragen, was Ihnen an der Tür
            gesagt wurde.
          </p>
        </div>
        <Button size="sm" onClick={neu} data-kita="abstimmung-neu" className="shrink-0">
          <Plus size={16} className="mr-1" /> Neue Abstimmung
        </Button>
      </div>

      {mehrereHaeuser && (
        <Select id="abstimmungen-haus" aria-label="Haus" value={haus} containerClassName="w-full sm:w-60"
          onChange={e => setHaus(e.target.value)}>
          <option value="">Alle Häuser</option>
          {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}

      {fehler && <p className="text-sm text-red-700" role="alert">{fehler}</p>}

      {zeilen.length === 0
        ? (
          <p className="text-sm text-gray-500" data-kita="abstimmungen-leer">
            Noch keine Abstimmung. Mit &bdquo;Neue Abstimmung&ldquo; fragen Sie die Eltern etwas zum Ankreuzen — zum
            Beispiel, wer zum Sommerfest kommt.
          </p>
        )
        : (
          <ul className="divide-y divide-gray-100" data-kita="abstimmungen-liste">
            {zeilen.map(a => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0" data-kita="abstimmung-zeile" data-abstimmung-id={a.id}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className={`font-semibold min-w-0 break-words ${a.offen ? 'text-navy' : 'text-gray-500'}`}>{a.titel}</p>
                  <span data-kita="abstimmung-stand"
                    className={`text-xs font-semibold rounded-full px-2 py-0.5 ${
                      a.offen ? 'bg-teal-50 text-teal-800' : 'bg-gray-100 text-gray-600'}`}>
                    {a.offen ? `läuft bis ${tagInWorten(a.bisTag)}` : `beendet am ${tagInWorten(a.bisTag)}`}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-0.5">
                  {mehrereHaeuser && !haus && <>{hausName(a.locationId)} · </>}
                  {a.ganzesHaus
                    ? 'Für das ganze Haus'
                    : a.gruppen.length > 0
                      ? `Für ${a.gruppen.map(g => g.name).join(', ')}`
                      : 'Für eine Gruppe, die es nicht mehr gibt'}
                  {' · '}{a.fragen.length === 1 ? 'eine Frage' : `${a.fragen.length} Fragen`}
                </p>
                <p className="text-sm text-gray-800 mt-0.5" data-kita="abstimmung-zahlen">
                  <span className="font-semibold">{a.beantwortet} von {a.betroffen}</span>{' '}
                  {a.betroffen === 1 ? 'Kind' : 'Kindern'} beantwortet
                  {a.antworten > a.beantwortet && (
                    <span className="text-gray-500">
                      {' '}— dazu {a.antworten - a.beantwortet === 1 ? 'eine Antwort' : `${a.antworten - a.beantwortet} Antworten`} für
                      Kinder, die sie nicht mehr betrifft
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                  <button type="button" className={`${knopf} text-teal-700`} data-kita="abstimmung-antworten"
                    disabled={detailLaedt} onClick={() => void oeffnen(a)}>
                    Antworten ansehen
                  </button>
                  <button type="button" className={`${knopf} text-teal-700`} data-kita="abstimmung-bearbeiten"
                    onClick={() => bearbeiten(a)}>
                    Bearbeiten
                  </button>
                  <button type="button" className={`${knopf} text-rose-700`} data-kita="abstimmung-loeschen"
                    onClick={() => setLoeschen(a)}>
                    Löschen
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

      {/* ── Anlegen und Ändern ─────────────────────────────────────────────── */}
      <Modal
        open={!!maske} onClose={() => setMaske(null)} size="lg" schliesstAmRand={false}
        title={maske?.id ? 'Abstimmung ändern' : 'Neue Abstimmung'}
      >
        {maske && (
          <form className="space-y-4" data-kita="abstimmung-maske"
            onSubmit={e => { e.preventDefault(); void speichern(false) }}>
            {fest && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                data-kita="abstimmung-fest">
                Zu dieser Abstimmung {maske.antworten === 1 ? 'liegt schon eine Antwort' : `liegen schon ${maske.antworten} Antworten`} vor.
                Die Fragen und die Gruppen stehen damit fest — ändern lassen sich Titel, Beschreibung und der
                letzte Tag.
              </p>
            )}
            {maske.beendet && (
              <p className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                Diese Abstimmung ist beendet. Mit einem neuen letzten Tag öffnen Sie sie wieder — dann können
                Eltern erneut antworten.
              </p>
            )}
            {mehrereHaeuser && (
              maske.id
                // Das Haus einer Abstimmung ändert sich nicht — ihre Gruppen und ihre Antworten hingen sonst an einem anderen.
                ? <p className="text-sm text-gray-600">Haus: <span className="font-semibold text-navy">{hausName(maske.locationId)}</span></p>
                : (
                  <Select id="abstimmung-haus" label="Haus" value={maske.locationId}
                    onChange={e => { setRueckfrage(''); setMaskenfehler(''); setMaske(m => (m ? { ...m, locationId: e.target.value, unitIds: [] } : m)) }}>
                    {d.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                )
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input id="abstimmung-titel" label="Titel" value={maske.titel} maxLength={ABSTIMMUNG.titel.max} required
                containerClassName="sm:col-span-2" placeholder="z. B. Sommerfest am 12. Juli"
                onChange={e => feld('titel', e.target.value)} />
              <Input id="abstimmung-bis" label="Antworten bis" type="date" value={maske.bisTag} required
                min={maske.id ? undefined : d.heute} onChange={e => feld('bisTag', e.target.value)} />
            </div>
            <Textarea id="abstimmung-beschreibung" label="Beschreibung" value={maske.beschreibung} rows={2}
              maxLength={ABSTIMMUNG.beschreibung}
              hint="Worum es geht. Nichts über ein einzelnes Kind — den Text lesen alle Eltern, die die Abstimmung betrifft."
              onChange={e => feld('beschreibung', e.target.value)} />

            <fieldset disabled={fest}>
              <legend className="block text-sm font-semibold text-navy mb-1.5">Für wen</legend>
              {gruppenImHaus.length === 0 && aufgeloest.length === 0
                ? <p className="text-sm text-gray-600">Für das ganze Haus — in diesem Haus gibt es keine Gruppen.</p>
                : (
                  <>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {gruppenImHaus.map(g => (
                        <label key={g.id} className="inline-flex items-center gap-2 text-sm text-gray-800">
                          <input
                            type="checkbox" id={`abstimmung-gruppe-${g.id}`} data-kita="abstimmung-gruppe"
                            className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                            checked={maske.unitIds.includes(g.id)}
                            onChange={e => feld('unitIds', e.target.checked
                              ? [...maske.unitIds, g.id] : maske.unitIds.filter(u => u !== g.id))}
                          />
                          {g.name}
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-1.5" data-kita="abstimmung-fuer-wen">
                      {maske.unitIds.length === 0
                        ? 'Keine Gruppe angekreuzt: Die Abstimmung gilt für das ganze Haus.'
                        : aufgeloest.length === maske.unitIds.length
                          ? 'Die Gruppe, für die diese Abstimmung angelegt wurde, gibt es nicht mehr — sie betrifft im Augenblick kein Kind.'
                          : 'Die Abstimmung gilt nur für die angekreuzten Gruppen.'}
                    </p>
                    {aufgeloest.length > 0 && !fest && (
                      <button type="button" className="text-xs font-semibold text-teal-700 mt-1" data-kita="abstimmung-zuordnung-entfernen"
                        onClick={() => feld('unitIds', maske.unitIds.filter(u => !aufgeloest.includes(u)))}>
                        Die aufgelöste Gruppe entfernen
                      </button>
                    )}
                  </>
                )}
            </fieldset>

            <fieldset disabled={fest} className="space-y-3">
              <legend className="block text-sm font-semibold text-navy">Fragen</legend>
              {maske.fragen.map((f, i) => (
                <div key={f.id} className="rounded-xl border border-gray-200 p-3 space-y-3" data-kita="frage" data-frage-nr={i + 1}>
                  <div className="flex items-start gap-2">
                    <Input id={`frage-${f.id}-text`} label={`Frage ${i + 1}`} value={f.text} maxLength={ABSTIMMUNG.frage.max}
                      required containerClassName="flex-1 min-w-0" placeholder="z. B. Kommt Ihr Kind mit?"
                      onChange={e => frageAendern(f.id, { text: e.target.value })} />
                    {maske.fragen.length > 1 && !fest && (
                      <button type="button" className="mt-7 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                        aria-label={`Frage ${i + 1} entfernen`} data-kita="frage-entfernen" onClick={() => frageEntfernen(f.id)}>
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Zum Ankreuzen</p>
                    <div className="space-y-2">
                      {f.optionen.map((o, j) => (
                        <div key={o.id} className="flex items-center gap-2">
                          <Input id={`option-${o.id}`} aria-label={`Frage ${i + 1}, Möglichkeit ${j + 1}`} value={o.text}
                            maxLength={ABSTIMMUNG.option.max} required containerClassName="flex-1 min-w-0"
                            data-kita="option" onChange={e => optionAendern(f, o.id, e.target.value)} />
                          {f.optionen.length > ABSTIMMUNG.optionenMindestens && !fest && (
                            <button type="button" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                              aria-label={`Möglichkeit ${j + 1} von Frage ${i + 1} entfernen`} data-kita="option-entfernen"
                              onClick={() => optionEntfernen(f, o.id)}>
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {f.optionen.length < ABSTIMMUNG.optionenHoechstens && !fest && (
                      <button type="button" className="text-xs font-semibold text-teal-700 mt-2" data-kita="option-neu"
                        onClick={() => frageAendern(f.id, { optionen: [...f.optionen, { id: neueKennung(), text: '' }] })}>
                        + Möglichkeit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select id={`frage-${f.id}-art`} label="Wie viele Kreuze" value={f.art}
                      onChange={e => frageAendern(f.id, { art: e.target.value as Frageart })}>
                      {FRAGEARTEN.map(a => <option key={a} value={a}>{FRAGEART_TEXT[a]}</option>)}
                    </Select>
                    {i > 0 && (
                      <Select id={`frage-${f.id}-wenn`} label="Gestellt wird sie"
                        value={f.wenn ? `${f.wenn.frage}:${f.wenn.option}` : ''}
                        onChange={e => {
                          const [frage, option] = e.target.value.split(':')
                          frageAendern(f.id, { wenn: e.target.value ? { frage, option } : null })
                        }}>
                        <option value="">immer</option>
                        {maske.fragen.slice(0, i).flatMap((davor, k) => davor.optionen.map(o => (
                          <option key={`${davor.id}:${o.id}`} value={`${davor.id}:${o.id}`}>
                            nur bei &bdquo;{o.text || `Möglichkeit ohne Text`}&ldquo; auf Frage {k + 1}
                          </option>
                        )))}
                      </Select>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-800">
                    <input type="checkbox" id={`frage-${f.id}-pflicht`}
                      className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                      checked={f.pflicht} onChange={e => frageAendern(f.id, { pflicht: e.target.checked })} />
                    Muss beantwortet werden
                  </label>
                </div>
              ))}
              {maske.fragen.length < ABSTIMMUNG.fragenHoechstens && !fest && (
                <button type="button" className={`${knopf} text-teal-700`} data-kita="frage-neu"
                  onClick={() => feld('fragen', [...maske.fragen, neueFrage()])}>
                  + Weitere Frage
                </button>
              )}
            </fieldset>

            {!maske.id && (
              <ElternpostHaken id="abstimmung-benachrichtigen" checked={maske.benachrichtigen}
                // Nicht über `feld`: Der Haken ändert nichts am Text, dem eine Rückfrage oder Fehlermeldung gilt.
                onChange={an => setMaske(m => (m ? { ...m, benachrichtigen: an } : m))}>
                Jedes Eltern-Konto, das die Abstimmung betrifft, bekommt eine Nachricht mit dem Titel und dem Tag,
                bis zu dem geantwortet werden kann — ohne die Fragen.
              </ElternpostHaken>
            )}

            {maskenfehler && <p className="text-sm text-red-700" role="alert" data-kita="abstimmung-fehler">{maskenfehler}</p>}
            {rueckfrage && (
              <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2"
                role="alert" data-kita="abstimmung-rueckfrage">
                <p>{rueckfrage}</p>
                <Button type="button" size="sm" variant="secondary" disabled={sendet}
                  data-kita="abstimmung-trotzdem" onClick={() => void speichern(true)}>
                  Trotzdem speichern
                </Button>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setMaske(null)}>Abbrechen</Button>
              <Button type="submit" loading={sendet} data-kita="abstimmung-speichern">
                {maske.id ? 'Änderung speichern' : 'Abstimmung anlegen'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Die Antworten ──────────────────────────────────────────────────── */}
      <Modal open={!!detail} onClose={schliessen} size="lg" title={detail?.abstimmung.titel ?? ''}>
        {detail && (
          <div className="space-y-5" data-kita="abstimmung-detail">
            <div>
              <p className="text-sm text-gray-600">
                {detail.abstimmung.offen
                  ? `Läuft bis ${tagInWorten(detail.abstimmung.bisTag)}`
                  : `Beendet am ${tagInWorten(detail.abstimmung.bisTag)} — Eltern können nicht mehr antworten, Sie können noch eintragen`}
                {' · '}
                {detail.abstimmung.ganzesHaus ? 'für das ganze Haus' : `für ${detail.abstimmung.gruppen.map(g => g.name).join(', ') || 'eine Gruppe, die es nicht mehr gibt'}`}
              </p>
              {detail.abstimmung.beschreibung && (
                <p className="text-sm text-gray-800 mt-1 whitespace-pre-line">{detail.abstimmung.beschreibung}</p>
              )}
              <p className="text-sm text-gray-800 mt-1" data-kita="detail-zahlen">
                <span className="font-semibold">{detail.beantwortet} von {detail.betroffen}</span>{' '}
                {detail.betroffen === 1 ? 'Kind' : 'Kindern'} beantwortet
              </p>
            </div>

            <div className="space-y-3" data-kita="auszaehlung">
              {detail.auszaehlung.map(f => (
                <div key={f.id} data-kita="auszaehlung-frage">
                  <p className="text-sm font-semibold text-navy">
                    {f.text}
                    {f.gestellt !== detail.beantwortet && (
                      <span className="font-normal text-gray-500"> — gestellt bei {f.gestellt} von {detail.beantwortet}</span>
                    )}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {f.optionen.map(o => (
                      <li key={o.id} className="grid grid-cols-[minmax(0,10rem)_1fr_2rem] items-center gap-2 text-sm"
                        data-kita="auszaehlung-zeile">
                        <span className="text-gray-800 break-words">{o.text}</span>
                        <span className="h-2 rounded-full bg-gray-100 overflow-hidden" aria-hidden="true">
                          <span className="block h-full bg-teal-500 rounded-full"
                            style={{ width: `${f.gestellt > 0 ? Math.round((o.stimmen / f.gestellt) * 100) : 0}%` }} />
                        </span>
                        <span className="text-right font-semibold text-navy tabular-nums" data-kita="stimmen">{o.stimmen}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div>
              <p className="text-sm font-semibold text-navy mb-1">Je Kind</p>
              {detail.zeilen.length === 0
                ? <p className="text-sm text-gray-500">Diese Abstimmung betrifft im Augenblick kein Kind.</p>
                : (
                  <ul className="divide-y divide-gray-100">
                    {detail.zeilen.map(z => (
                      <li key={z.kindId} className="py-2.5" data-kita="antwortzeile" data-kind={z.kindId}>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <p className="font-semibold text-navy">{z.nachname}, {z.vorname}</p>
                          {z.gruppe && <span className="text-xs text-gray-500">{z.gruppe}</span>}
                          {!z.betroffen && (
                            <span className="text-xs font-semibold rounded-full px-2 py-0.5 bg-gray-100 text-gray-600" data-kita="nicht-betroffen">
                              betrifft das Kind nicht mehr — zählt nicht mit
                            </span>
                          )}
                        </div>
                        {eintrag?.kindId === z.kindId
                          ? (
                            <div className="mt-2 rounded-xl bg-gray-50 border border-gray-100 p-3 space-y-3" data-kita="antwort-eintrag">
                              <Antwortfelder fragen={detail.abstimmung.fragen} antwort={eintrag.antwort} name={`eintrag-${z.kindId}`}
                                gesperrt={sendet} onChange={antwort => { setEintragfehler(''); setEintrag({ kindId: z.kindId, antwort }) }} />
                              {eintragfehler && <p className="text-sm text-red-700" role="alert" data-kita="eintrag-fehler">{eintragfehler}</p>}
                              <div className="flex gap-2">
                                <Button type="button" size="sm" loading={sendet} data-kita="antwort-speichern" onClick={() => void eintragen()}>
                                  Eintragen
                                </Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => { setEintrag(null); setEintragfehler('') }}>
                                  Abbrechen
                                </Button>
                              </div>
                            </div>
                          )
                          : (
                            <>
                              <div className="mt-0.5">
                                <AntwortInWorten fragen={detail.abstimmung.fragen} antwort={z.antwort} />
                              </div>
                              {z.antwort && (
                                <p className="text-xs text-gray-500 mt-0.5" data-kita="antwort-quelle">
                                  {z.quelle === 'einrichtung' ? 'von der Einrichtung eingetragen' : 'von den Eltern'}
                                  {z.am ? ` · ${zeitpunkt(z.am)}` : ''}
                                </p>
                              )}
                              {weg === z.kindId && z.antwort
                                ? (
                                  <div className="mt-1.5 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2"
                                    role="alert" data-kita="zuruecknehmen-frage">
                                    <p>
                                      {z.quelle === 'einrichtung'
                                        ? 'Den Eintrag der Einrichtung für dieses Kind zurücknehmen?'
                                        : 'Die Antwort der Eltern zurücknehmen? Benachrichtigt werden sie nicht.'}
                                    </p>
                                    <div className="flex gap-2">
                                      <Button type="button" size="sm" variant="danger" data-kita="zuruecknehmen-ja" onClick={() => void zuruecknehmen(z)}>
                                        Zurücknehmen
                                      </Button>
                                      <Button type="button" size="sm" variant="ghost" onClick={() => setWeg(null)}>Abbrechen</Button>
                                    </div>
                                  </div>
                                )
                                : (
                                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                    {z.betroffen && (
                                      <button type="button" className={`${knopf} text-teal-700`} data-kita="antwort-eintragen"
                                        onClick={() => { setEintragfehler(''); setWeg(null); setEintrag({ kindId: z.kindId, antwort: z.antwort ?? {} }) }}>
                                        {z.antwort ? 'Ändern' : 'Für das Kind eintragen'}
                                      </button>
                                    )}
                                    {z.antwort && (
                                      <button type="button" className={`${knopf} text-rose-700`} data-kita="antwort-zuruecknehmen"
                                        onClick={() => setWeg(z.kindId)}>
                                        Zurücknehmen
                                      </button>
                                    )}
                                  </div>
                                )}
                            </>
                          )}
                      </li>
                    ))}
                  </ul>
                )}
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="ghost" onClick={schliessen}>Schließen</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!loeschen} onClose={() => setLoeschen(null)} onConfirm={() => void entfernen()}
        title="Abstimmung löschen?"
        message={loeschen
          ? loeschen.antworten > 0
            ? `„${loeschen.titel}" wird gelöscht — mit ${loeschen.antworten === 1 ? 'der einen Antwort' : `allen ${loeschen.antworten} Antworten`}. Das lässt sich nicht zurückholen.`
            : `„${loeschen.titel}" verschwindet — auch bei den Eltern.`
          : ''}
      />
    </div>
  )
}
