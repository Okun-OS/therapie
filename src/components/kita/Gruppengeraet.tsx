'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, Blocks, Delete, Loader2, Lock, RefreshCw, Tablet, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Gruppenliste } from './Gruppenliste'
import { KitaAbrufContext, type KitaAbruf } from '@/lib/kita/abruf'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import {
  CHIPBILD_MS, CHIPBILD_TEXT, LESER_PAUSE_MS, chipbild, leserHaelt, leserpause, lesertaste, type Chipbild, type Leserpuffer,
} from '@/lib/kita/chipleser'
import {
  SPERRBILD_NACHSEHEN_MS, STOERUNG_NACHSEHEN_MS, antwortlage, auskunftsfolge, codeTippen, codeVollstaendig,
  fehlversuchshinweis, frist, geraetekopf, lageAus, lebenszeichenFaellig, nachEntsperrfehler, offenBisNach,
  pinBereit, pinTaste, restAus, stilleAnfrage,
} from '@/lib/kita/geraeteseite'

/**
 * §383 Die Seite des Gruppengeräts — `/geraet`.
 *
 * VIER BILDSCHIRME
 *
 *   koppeln     Das Tablet ist (noch) kein Gerät. Ein Feld für den Code, den
 *               die Leitung vor sich hat.
 *   gesperrt    Der Ruhezustand: der Name der Gruppe und die Namen derer, die
 *               entsperren können — kein Kind, keine Zahl. Wer seinen Namen
 *               antippt, bekommt das Ziffernfeld.
 *   offen       Die Liste der Gruppe — dieselbe wie am Telefon der Fachkraft
 *               (`Gruppenliste`), nur dass sie hier über das Gerät fragt.
 *   stoerung    Der Server ist nicht zu erreichen oder die Kita-Edition nicht
 *               eingerichtet. Die Seite versucht es von selbst wieder.
 *
 * WER ENTSCHEIDET
 * Der Server. Diese Seite zeigt, was er sagt, und sperrt den Bildschirm von
 * selbst — eher einen Augenblick zu früh als zu spät (`geraeteseite.ts`).
 * Was sie nie tut: von sich aus AUFMACHEN (`auskunftsfolge`). Vom gesperrten
 * Bildschirm führt nur eine PIN zur Liste, die in DIESER Seite eingegeben
 * wurde. Eine Auskunft „das Gerät ist offen" öffnet die Liste nur als erste
 * Auskunft nach dem Laden — und auch dann nicht, wenn an diesem Tablet seit
 * der letzten PIN jemand gesperrt hat (der Merker unten).
 *
 * LESEN UND TIPPEN ÜBERLAPPEN SICH (die Lehre aus §379)
 * Eine Antwort, die vor einem Tippen angefragt wurde, kann nach ihm ankommen.
 * Deshalb zählt `folge` jede Handlung, die den Zustand ändert (koppeln,
 * entsperren, sperren) — wenn sie beginnt UND wenn sie gelungen ist. Jede
 * Anfrage merkt sich die Zahl, mit der sie losging; steht bei ihrer Antwort
 * eine andere da, gilt die Antwort nicht mehr. Ohne das könnte die Auskunft
 * von eben den gesperrten Bildschirm über eine frisch entsperrte Liste legen
 * — oder umgekehrt.
 *
 * ZWEI FENSTER AUF EINEM TABLET
 * teilen sich die Kekse und den Merker. Sperrt eines, ist auch das andere zu
 * (seine nächste Anfrage bekommt 423). Entsperrt eines, bleibt das andere
 * gesperrt, bis dort jemand seine PIN eingibt. Zu ist der sichere Zustand.
 */

interface Stand {
  bezeichnung: string
  gruppe: string | null
  haus: string | null
  entsperrt: boolean
  entsperrtVon: string | null
  fachkraefte: { id: string; name: string }[]
  minuten: number
  pin: { min: number; max: number }
}

type Ansicht = 'laedt' | 'koppeln' | 'gesperrt' | 'offen' | 'stoerung'

const JSON_KOPF = { 'Content-Type': 'application/json' }
const TASTEN = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/*
 * DER MERKER „HIER WURDE GESPERRT"
 * Tippt jemand „Fertig", während das Tablet kein Netz hat, ist der Bildschirm
 * zu — der Server aber weiß nichts davon und hält das Gerät bis zum Ende
 * seiner Frist für offen. Lüde in dieser Zeit jemand die Seite neu, bekäme
 * sie die Auskunft „offen" und stünde wieder auf der Liste. Deshalb merkt
 * sich der Browser, dass gesperrt wurde, bis wieder jemand eine PIN eingibt.
 *
 * Er steht im Speicher des Browsers und nicht nur in dieser Seite: Er soll
 * ein Neuladen überstehen und für jedes Fenster gelten — so weit wie die
 * Kekse des Geräts. Er enthält nichts als „ja": kein Kind, keinen Namen.
 * Lässt der Browser nichts speichern (privates Fenster), gilt er, solange
 * die Seite nicht neu geladen wird.
 */
const ZU_MERKER = 'okun-geraet-zu'
let speicherGeht = true
let zuOhneSpeicher = false

function zuMerken(zu: boolean) {
  zuOhneSpeicher = zu
  try {
    if (zu) window.localStorage.setItem(ZU_MERKER, '1')
    else window.localStorage.removeItem(ZU_MERKER)
  } catch {
    speicherGeht = false
  }
}

function zuGemerkt(): boolean {
  if (speicherGeht) {
    try {
      // Der Speicher zählt, nicht das Gedächtnis dieser Seite: Hat ein anderes Fenster inzwischen entsperrt, ist der Merker dort gelöscht worden.
      return window.localStorage.getItem(ZU_MERKER) === '1'
    } catch {
      speicherGeht = false
    }
  }
  return zuOhneSpeicher
}

export function Gruppengeraet() {
  const [ansicht, setAnsicht] = useState<Ansicht>('laedt')
  const [stand, setStand] = useState<Stand | null>(null)
  const [stoerung, setStoerung] = useState('')
  /** Hat diese Seite das Tablet schon einmal als Gerät gesehen? Dann sagt der Koppel-Bildschirm, dass es das nicht mehr ist. */
  const [warGekoppelt, setWarGekoppelt] = useState(false)
  const [code, setCode] = useState('')
  const [gewaehlt, setGewaehlt] = useState<{ id: string; name: string } | null>(null)
  const [pin, setPin] = useState('')
  const [meldung, setMeldung] = useState('')
  const [sendet, setSendet] = useState(false)
  /** Unter wessen Namen das Gerät offen ist — abgekürzt, wie der Server ihn nennt. */
  const [wer, setWer] = useState<string | null>(null)
  const [hinweis, setHinweis] = useState<string | null>(null)
  const [vonSelbst, setVonSelbst] = useState(false)
  /** Die Seite ist im Hintergrund (Bildschirm aus, andere App): Die Liste ist abgedeckt, bis feststeht, dass die Zeit nicht um ist. */
  const [verdeckt, setVerdeckt] = useState(false)
  /** §392 Was das Tablet einem Kind gerade sagt, das seinen Chip vorgehalten hat — nie einen Namen. */
  const [chip, setChip] = useState<Chipbild | null>(null)
  const chipWeg = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Läuft gerade eine Meldung zum Server? Ein Chip, der zweimal hintereinander piept, ist EINE Meldung. */
  const chipLaeuft = useRef(false)

  /** Zählt jede Handlung, die den Zustand ändert — siehe oben, „Lesen und Tippen". */
  const folge = useRef(0)
  /** Bis wann der Bildschirm offen bleibt — Uhr des Tablets, von der Frage an gerechnet. */
  const offenBis = useRef(0)
  const zeiten = useRef({ beruehrtUm: 0, verlaengertUm: 0, versuchtUm: 0 })
  const minuten = useRef(5)
  /** Läuft gerade ein „Sperren" zum Server? Solange gilt keine Auskunft über den Zustand. */
  const schliesst = useRef(0)
  /** Ist noch keine Auskunft angekommen? Nur die erste darf die Liste öffnen (`auskunftsfolge`). */
  const erste = useRef(true)
  /** Läuft gerade ein Koppeln oder Entsperren? Ein doppelter Tipp wären sonst zwei Versuche — bei einer falschen PIN zwei gezählte. */
  const beschaeftigt = useRef(false)
  /** Hat seit dem Öffnen der Liste jemand getippt? Nach einer PIN ja; nach einem Neuladen der Seite erst mit der ersten Berührung (`stilleAnfrage`). */
  const getippt = useRef(false)
  /** Was gerade dasteht — sofort, nicht erst nach dem nächsten Zeichnen. Geändert wird es nur über `zeige`. */
  const sicht = useRef<Ansicht>('laedt')
  const zeige = useCallback((a: Ansicht) => { sicht.current = a; setAnsicht(a) }, [])

  /** JEDE Anfrage dieser Seite geht hier durch — keine ohne den Kopf des Geräts. */
  const frage = useCallback((pfad: string, init: RequestInit = {}, still = false): Promise<Response> => {
    const kopf = new Headers(init.headers)
    const eigen = geraetekopf(still)
    Object.keys(eigen).forEach(name => kopf.set(name, eigen[name]))
    return fetch(pfad, { ...init, headers: kopf, cache: 'no-store' })
  }, [])

  /**
   * §392 Ein Chip ist eingelesen: Die Nummer geht zum Server, und das Tablet sagt dem Kind, was daraus wurde.
   * STILL — niemand aus dem Team hat getippt —, und ohne dass die Nummer irgendwo auf der Seite stehen bleibt.
   */
  const chipSenden = useCallback(async (nummer: string) => {
    if (chipLaeuft.current) return
    chipLaeuft.current = true
    let bild: Chipbild
    try {
      const r = await frage('/api/geraet/chip', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nummer }),
      }, true)
      bild = chipbild(r.status, await r.json().catch(() => ({})) as { gemeldet?: unknown; schon?: unknown })
    } catch {
      bild = 'stoerung'
    }
    chipLaeuft.current = false
    setChip(bild)
    if (chipWeg.current) clearTimeout(chipWeg.current)
    chipWeg.current = setTimeout(() => setChip(null), CHIPBILD_MS)
  }, [frage])
  const chipSendenRef = useRef(chipSenden)
  chipSendenRef.current = chipSenden
  useEffect(() => () => { if (chipWeg.current) clearTimeout(chipWeg.current) }, [])

  /*
   * §392 DAS LESEGERÄT
   * Für den Browser ist es eine Tastatur: Es „tippt" die Nummer des Chips und
   * drückt Enter (`chipleser.ts` sagt, woran man es von einem Menschen
   * unterscheidet). Zwei Dinge dürfen dabei nicht geschehen — beide stünden
   * sonst da, sobald ein Kind seinen Chip vorhält:
   *
   *   • Die Ziffern landen im PIN-Feld, und das Enter schickt sie als PIN ab:
   *     ein gezählter Fehlversuch für die Fachkraft, die gerade gewählt war.
   *   • Der Tastendruck zählt als Berührung und hält das Tablet offen: Eine
   *     Gruppe, in der alle paar Minuten ein Kind kommt, sperrte nie.
   *
   * Deshalb steht dieser Lauscher VOR den beiden anderen (dem der Berührungen
   * und dem der PIN — er wird als erster eingehängt und bleibt es) und hält
   * jede Taste, die zu einer Nummer gehören könnte, einen Augenblick zurück.
   * War es ein Mensch, gehen die Tasten danach weiter, als wäre nichts
   * gewesen; war es ein Chip, geht keine weiter.
   *
   * IN EINEM EINGABEFELD wird nichts zurückgehalten — dort tippt jemand, und
   * was getippt wird, muss sofort dastehen. Nur das Enter am Ende einer
   * eingelesenen Nummer wird geschluckt: Sonst schickte ein Chip das Formular
   * ab, in dem die Fachkraft gerade schreibt.
   */
  useEffect(() => {
    let puffer: Leserpuffer | null = null
    let pause: ReturnType<typeof setTimeout> | null = null
    let gibtWeiter = false
    const weiter = (tasten: string[]) => {
      gibtWeiter = true
      try {
        for (const key of tasten) window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      } finally {
        gibtWeiter = false
      }
    }
    const taste = (e: KeyboardEvent) => {
      if (gibtWeiter || e.ctrlKey || e.metaKey || e.altKey) return
      if (sicht.current !== 'gesperrt' && sicht.current !== 'offen') return
      const ziel = e.target
      const imFeld = ziel instanceof HTMLElement && (ziel.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName))
      const haelt = leserHaelt(puffer, e.key, e.timeStamp)
      if (!haelt && !puffer) return
      const s = lesertaste(puffer, e.key, e.timeStamp)
      puffer = s.puffer
      if (pause) { clearTimeout(pause); pause = null }
      if (imFeld) {
        // Getippt ist getippt. Nur das Enter eines Chips geht nicht weiter.
        if (s.chip) { e.preventDefault(); e.stopImmediatePropagation(); void chipSendenRef.current(s.chip) }
        return
      }
      if (haelt) { e.preventDefault(); e.stopImmediatePropagation() }
      weiter(s.weiter)
      if (s.chip) void chipSendenRef.current(s.chip)
      if (puffer) {
        pause = setTimeout(() => { const t = leserpause(puffer); puffer = null; pause = null; weiter(t) }, LESER_PAUSE_MS)
      }
    }
    window.addEventListener('keydown', taste, true)
    return () => { window.removeEventListener('keydown', taste, true); if (pause) clearTimeout(pause) }
  }, [])

  /** Der Bildschirm geht zu — sofort, bevor irgendetwas gefragt wird. */
  const zu = useCallback((selbst: boolean) => {
    folge.current++
    zuMerken(true)
    zeige('gesperrt')
    setWer(null); setHinweis(null); setGewaehlt(null); setPin(''); setMeldung(''); setVerdeckt(false)
    setVonSelbst(selbst)
  }, [zeige])

  /** Eine Störung. Was gerade dasteht, bleibt nach Möglichkeit stehen. */
  const stoert = useCallback((text: string, voruebergehend: boolean) => {
    const s = sicht.current
    // Eine offene Liste wirft eine Störung der Auskunft nicht hinaus: Die Frist läuft weiter, und die Liste meldet selbst, was sie nicht bekommt.
    if (s === 'offen') return
    // Der Server ist einen Augenblick nicht da (eine neue Fassung läuft an): Die Namen bleiben stehen, die Seite fragt später wieder.
    if (voruebergehend && (s === 'gesperrt' || s === 'koppeln')) return
    setStoerung(text); zeige('stoerung')
  }, [zeige])

  const standLesen = useCallback(async () => {
    const nummer = folge.current
    const gefragtUm = Date.now()
    let r: Response
    try {
      r = await frage('/api/geraet', {}, true)
    } catch {
      if (nummer === folge.current) stoert(KEINE_VERBINDUNG, true)
      return
    }
    const d = await r.json().catch(() => ({}))
    if (nummer !== folge.current || schliesst.current > 0) return

    const lage = lageAus(r.status, d)
    if (lage.art === 'stoerung') { stoert(lage.text, lage.voruebergehend); return }
    const ersteAuskunft = erste.current
    erste.current = false
    if (lage.art === 'koppeln') {
      setStand(null); setWer(null); setHinweis(null); setGewaehlt(null); setPin(''); zeige('koppeln')
      return
    }

    const s = d as Stand
    setStand(s); setWarGekoppelt(true)
    minuten.current = typeof s.minuten === 'number' && s.minuten > 0 ? s.minuten : 5

    // „Offen" ohne eine Frist, mit der sich rechnen lässt, ist für die Seite nicht offen.
    const rest = lage.art === 'offen' ? restAus(d) ?? 0 : 0
    const folgt = auskunftsfolge(rest > 0, {
      zeigtListe: sicht.current === 'offen', ersteAuskunft, zuGemerkt: zuGemerkt(),
    })
    if (folgt === 'auf') {
      offenBis.current = offenBisNach(gefragtUm, rest)
      zeiten.current = { beruehrtUm: gefragtUm, verlaengertUm: gefragtUm, versuchtUm: 0 }
      // Ohne PIN wieder offen (die Seite wurde neu geladen): Getippt hat hier noch niemand.
      getippt.current = false
      setWer(s.entsperrtVon); setVonSelbst(false); setVerdeckt(false); zeige('offen')
      return
    }
    if (folgt === 'bleibt-auf') {
      // Eine Auskunft, die VOR der letzten Verlängerung hinausging, weiß von ihr nichts — sie stellte die Frist zurück.
      if (gefragtUm >= zeiten.current.verlaengertUm) offenBis.current = offenBisNach(gefragtUm, rest)
      setWer(s.entsperrtVon)
      return
    }
    if (sicht.current === 'offen') zu(false)
    else zeige('gesperrt')
    if (folgt === 'zu-und-nachholen') {
      try {
        await frage('/api/geraet/sperren', { method: 'POST' })
      } catch { /* beim nächsten Nachsehen wieder */ }
    }
  }, [frage, stoert, zeige, zu])

  /**
   * §383 Beim Laden gilt EINE Auskunft.
   *
   * Vorher stand hier `useEffect(() => { void standLesen() }, [standLesen])`,
   * ohne Abräumen. Der Entwicklungsserver baut jede Seite zur Probe zweimal
   * auf (React, strenger Modus) und fragt damit zweimal; dort wurden BEIDE
   * Antworten angewandt. Die zweite stellte richtig, was die erste falsch
   * machte: Öffnete die erste die Liste zu Unrecht, schloss die zweite sie
   * wieder — nach einem Augenblick, in dem die Namen der Kinder zu sehen
   * waren. Zwei Gegenproben zum ersten Lesen nach dem Laden blieben deshalb
   * unbemerkt (X234, X250), und der fertige Bau, der nur einmal aufbaut,
   * hätte sich anders verhalten als alles, woran geprüft wurde.
   *
   * Jetzt zählt das Abräumen `folge` weiter: Die Antwort auf die Frage eines
   * Aufbaus, den es nicht mehr gibt, ist überholt wie jede, die von einer
   * Handlung überholt wurde (`standLesen` verwirft sie, bevor es `erste`
   * anfasst). Im fertigen Bau läuft das Abräumen nur, wenn die Seite
   * verlassen wird.
   */
  const abgebaut = useCallback(() => { folge.current++ }, [])
  useEffect(() => {
    void standLesen()
    return abgebaut
  }, [standLesen, abgebaut])

  /** Sperren — von Hand („Fertig") oder weil die Zeit um ist. Erst der Bildschirm, dann der Server. */
  const sperren = useCallback(async (selbst: boolean) => {
    // Doppelt getippt, oder der Takt und eine Berührung im selben Augenblick: Zu ist schon.
    if (sicht.current !== 'offen') return
    zu(selbst)
    schliesst.current++
    try {
      await frage('/api/geraet/sperren', { method: 'POST' })
    } catch { /* Der Bildschirm ist zu und der Merker steht: Das Sperren wird nachgeholt, sobald der Server wieder antwortet. */ }
    schliesst.current--
    folge.current++
    void standLesen()
  }, [frage, zu, standLesen])

  /** Der Abruf für die Gruppenliste: mit dem Kopf des Geräts — und mit einem Blick auf jede Antwort. */
  const abruf = useCallback<KitaAbruf>(async (pfad, init, art) => {
    const nummer = folge.current
    const gesendetUm = Date.now()
    // Was die Liste von selbst nachlädt, hat niemand ausgelöst — es verlängert nichts (`lib/kita/abruf.ts`).
    // Dasselbe gilt für ihr erstes Laden nach einem Neuladen der Seite, solange niemand getippt hat.
    const still = stilleAnfrage(!!art?.vonSelbst, getippt.current)
    const r = await frage(pfad, init, still)
    // Inzwischen gesperrt oder neu entsperrt: Diese Antwort sagt über den Zustand von JETZT nichts mehr.
    if (nummer !== folge.current) return r
    if (r.status === 401 || r.status === 423) {
      const d = await r.clone().json().catch(() => ({})) as { code?: unknown }
      const lage = antwortlage(r.status, d.code)
      if (lage === 'gesperrt') { zu(false); void standLesen() }
      else if (lage === 'koppeln') {
        folge.current++
        setStand(null); setWer(null); setHinweis(null); zeige('koppeln')
      }
    } else if (r.ok && !still) {
      // Der Server hat verlängert, als er die Anfrage annahm — also frühestens, als sie hinausging.
      offenBis.current = Math.max(offenBis.current, gesendetUm + minuten.current * 60_000)
      zeiten.current.verlaengertUm = Math.max(zeiten.current.verlaengertUm, gesendetUm)
    }
    return r
  }, [frage, zu, standLesen, zeige])

  const lebenszeichen = useCallback(async () => {
    zeiten.current.versuchtUm = Date.now()
    try {
      await abruf('/api/kita/gruppe/lebenszeichen', { method: 'POST' })
    } catch { /* Ohne Netz läuft die Frist weiter, wie der Server sie kennt. */ }
  }, [abruf])

  // ── Offen: Berührungen zählen, die Frist läuft ───────────────────────────
  useEffect(() => {
    if (ansicht !== 'offen') return
    const pruefen = () => {
      if (sicht.current !== 'offen') return false
      const jetzt = Date.now()
      if (frist(offenBis.current, jetzt).abgelaufen) { void sperren(true); return false }
      if (lebenszeichenFaellig(zeiten.current, jetzt)) void lebenszeichen()
      return true
    }
    const beruehrt = () => { getippt.current = true; zeiten.current.beruehrtUm = Date.now(); if (pruefen()) setVerdeckt(false) }
    /*
     * Im Hintergrund läuft der Takt langsamer oder gar nicht. Deshalb wird
     * die Liste abgedeckt, sobald die Seite verschwindet, und erst wieder
     * gezeigt, wenn feststeht, dass die Zeit nicht um ist — sonst stünden
     * beim Aufwecken des Tablets für einen Augenblick die Namen von vorhin da.
     */
    const sichtbar = () => {
      if (document.visibilityState !== 'visible') { setVerdeckt(true); return }
      if (pruefen()) { setVerdeckt(false); void standLesen() }
    }
    // Auch `click`: Eine Bedienhilfe (Vorlesen, Sprachsteuerung) löst einen Knopf aus, ohne dass ein Finger aufsetzt.
    window.addEventListener('pointerdown', beruehrt, true)
    window.addEventListener('keydown', beruehrt, true)
    window.addEventListener('click', beruehrt, true)
    window.addEventListener('wheel', beruehrt, { capture: true, passive: true })
    document.addEventListener('visibilitychange', sichtbar)
    const takt = setInterval(pruefen, 1000)
    return () => {
      window.removeEventListener('pointerdown', beruehrt, true)
      window.removeEventListener('keydown', beruehrt, true)
      window.removeEventListener('click', beruehrt, true)
      window.removeEventListener('wheel', beruehrt, true)
      document.removeEventListener('visibilitychange', sichtbar)
      clearInterval(takt)
    }
  }, [ansicht, lebenszeichen, sperren, standLesen])

  // ── Gesperrt oder gestört: von selbst nachsehen ──────────────────────────
  useEffect(() => {
    if (ansicht !== 'gesperrt' && ansicht !== 'stoerung') return
    const sichtbar = () => { if (document.visibilityState === 'visible') void standLesen() }
    document.addEventListener('visibilitychange', sichtbar)
    const takt = setInterval(
      () => { void standLesen() }, ansicht === 'gesperrt' ? SPERRBILD_NACHSEHEN_MS : STOERUNG_NACHSEHEN_MS,
    )
    return () => { document.removeEventListener('visibilitychange', sichtbar); clearInterval(takt) }
  }, [ansicht, standLesen])

  const koppeln = async () => {
    if (!codeVollstaendig(code) || beschaeftigt.current) return
    beschaeftigt.current = true
    setSendet(true); setMeldung('')
    folge.current++
    try {
      const r = await frage('/api/geraet/koppeln', { method: 'POST', headers: JSON_KOPF, body: JSON.stringify({ code }) })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        folge.current++
        setCode(''); zeige('laedt')
        await standLesen()
      } else setMeldung(fehlertext(d, 'Das Koppeln hat nicht geklappt.'))
    } catch {
      setMeldung(KEINE_VERBINDUNG)
    } finally {
      beschaeftigt.current = false
      setSendet(false)
    }
  }

  const grenzen = stand?.pin ?? { min: 4, max: 6 }

  const entsperren = async () => {
    if (!gewaehlt || !pinBereit(pin, grenzen.min, grenzen.max) || beschaeftigt.current) return
    beschaeftigt.current = true
    setSendet(true); setMeldung('')
    // Ab hier gilt keine ältere Auskunft mehr — auch nicht, wenn das Entsperren scheitert.
    folge.current++
    const gesendetUm = Date.now()
    try {
      const r = await frage('/api/geraet/entsperren', {
        method: 'POST', headers: JSON_KOPF, body: JSON.stringify({ employeeId: gewaehlt.id, pin }),
      })
      const d = await r.json().catch(() => ({})) as Record<string, unknown>
      setPin('')
      if (r.ok) {
        // Auch keine Auskunft, die WÄHREND des Entsperrens hinausging: Sie kann noch „gesperrt" sagen.
        folge.current++
        zuMerken(false)
        getippt.current = true
        offenBis.current = gesendetUm + minuten.current * 60_000
        zeiten.current = { beruehrtUm: gesendetUm, verlaengertUm: gesendetUm, versuchtUm: 0 }
        setWer(typeof d.name === 'string' ? d.name : gewaehlt.name)
        setHinweis(fehlversuchshinweis(d.fehlversucheZuvor))
        setGewaehlt(null); setVonSelbst(false); setVerdeckt(false); zeige('offen')
        return
      }
      setMeldung(fehlertext(d, 'Das hat nicht geklappt.'))
      const weiter = nachEntsperrfehler(r.status, d)
      if (weiter === 'koppeln') { setStand(null); setGewaehlt(null); zeige('koppeln') }
      else if (weiter === 'zurueck') { setGewaehlt(null); void standLesen() }
    } catch {
      setMeldung(KEINE_VERBINDUNG)
    } finally {
      beschaeftigt.current = false
      setSendet(false)
    }
  }

  // Das Ziffernfeld geht auch mit einer Tastatur — manches Tablet hat eine, und wer eine hat, sucht die Ziffern nicht auf dem Bildschirm.
  const tippen = useRef<(taste: string) => void>(() => undefined)
  tippen.current = (taste: string) => {
    if (taste === 'Enter') void entsperren()
    else if (taste === 'Escape') { setGewaehlt(null); setPin(''); setMeldung('') }
    else setPin(p => pinTaste(p, taste === 'Backspace' ? 'zurueck' : taste, grenzen.max))
  }
  const feldOffen = ansicht === 'gesperrt' && !!gewaehlt
  useEffect(() => {
    if (!feldOffen) return
    const taste = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        tippen.current(e.key)
      }
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [feldOffen])

  // ── Die Bildschirme ──────────────────────────────────────────────────────

  if (ansicht === 'laedt') {
    return (
      <Rahmen kennung="laedt">
        <p className="text-sm text-gray-500 inline-flex items-center gap-2">
          <Loader2 size={16} className="animate-spin" /> Das Gruppengerät wird geladen …
        </p>
      </Rahmen>
    )
  }

  if (ansicht === 'stoerung') {
    return (
      <Rahmen kennung="stoerung">
        <AlertTriangle size={28} className="text-amber-600" />
        <p className="text-navy font-semibold" data-geraet="stoerung-text">{stoerung}</p>
        <Button onClick={() => void standLesen()} data-geraet="nochmal"><RefreshCw size={16} /> Noch einmal versuchen</Button>
        <p className="text-xs text-gray-500">Die Seite versucht es auch von selbst wieder.</p>
      </Rahmen>
    )
  }

  if (ansicht === 'koppeln') {
    return (
      <Rahmen kennung="koppeln">
        <Tablet size={32} className="text-teal-600" />
        <h1 className="text-navy font-bold text-2xl">Gruppengerät einrichten</h1>
        {warGekoppelt && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2" data-geraet="nicht-mehr">
            Dieses Tablet war ein Gruppengerät und ist es nicht mehr: Die Leitung hat es ausgeschaltet oder für ein
            anderes Tablet einen neuen Code geholt.
          </p>
        )}
        <p className="text-sm text-gray-600">
          Dieses Tablet gehört noch zu keiner Gruppe. Die Leitung legt in der Kita-Edition ein Gruppengerät an und
          bekommt dafür einen Code. Er gilt eine Viertelstunde und ein einziges Mal.
        </p>
        <label className="block w-full text-left text-sm font-semibold text-navy">Code
          <input
            name="geraet-code" value={code} onChange={e => { setCode(codeTippen(e.target.value)); setMeldung('') }}
            onKeyDown={e => { if (e.key === 'Enter') void koppeln() }}
            placeholder="ABCD-EFGH" maxLength={12} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
            className="mt-1.5 w-full h-14 rounded-xl border border-gray-300 px-3 text-center text-2xl font-mono tracking-[0.2em] text-navy bg-white"
          />
        </label>
        {meldung && <p className="text-sm text-red-700" role="alert" data-geraet="meldung">{meldung}</p>}
        <Button size="lg" className="w-full" onClick={() => void koppeln()} disabled={!codeVollstaendig(code)} loading={sendet} data-geraet="koppeln-senden">
          Koppeln
        </Button>
        <p className="text-xs text-gray-500">
          Danach zeigt das Tablet die Liste EINER Gruppe — und erst, wenn eine Fachkraft ihre PIN eingegeben hat.
          Eine Anmeldung trägt es nie.
        </p>
      </Rahmen>
    )
  }

  const titel = stand?.gruppe ?? stand?.bezeichnung ?? 'Gruppengerät'

  if (ansicht === 'gesperrt') {
    return (
      <>
      <Rahmen kennung="gesperrt">
        <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
          <Lock size={24} className="text-gray-500" />
        </div>
        <div>
          <h1 className="text-navy font-bold text-2xl" data-geraet="gruppe">{titel}</h1>
          <p className="text-sm text-gray-500">
            {[stand?.gruppe ? stand.bezeichnung : null, stand?.haus].filter(Boolean).join(' · ') || 'Gruppengerät'}
          </p>
        </div>
        {vonSelbst && !gewaehlt && (
          <p className="text-xs text-gray-500" data-geraet="von-selbst">
            Von selbst gesperrt — eine Weile hat niemand getippt.
          </p>
        )}
        {meldung && <p className="text-sm text-red-700" role="alert" data-geraet="meldung">{meldung}</p>}

        {!gewaehlt ? (
          (stand?.fachkraefte.length ?? 0) === 0 ? (
            <p className="text-sm text-gray-600" data-geraet="niemand">
              In diesem Haus hat noch niemand eine PIN für das Gruppengerät. Jede:r legt die eigene fest — am eigenen
              Gerät, nach der Anmeldung. Danach steht der Name hier.
            </p>
          ) : (
            <div className="w-full space-y-2.5">
              <p className="text-sm font-semibold text-navy">Wer bist du?</p>
              <div className="grid grid-cols-2 gap-2.5">
                {stand!.fachkraefte.map(f => (
                  <button key={f.id} type="button" data-geraet-name={f.id}
                    onClick={() => { setGewaehlt(f); setPin(''); setMeldung('') }}
                    className="min-h-[3.5rem] rounded-2xl border border-gray-200 bg-white px-3 py-2 text-navy font-semibold text-lg active:bg-gray-100">
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
          )
        ) : (
          <div className="w-full space-y-4" data-geraet="pinfeld">
            <p className="text-sm text-navy">PIN von <span className="font-bold">{gewaehlt.name}</span></p>
            <div className="flex justify-center gap-2.5" data-geraet="pin-punkte" data-anzahl={pin.length}
              role="img" aria-label={`${pin.length} von höchstens ${grenzen.max} Ziffern eingegeben`}>
              {Array.from({ length: grenzen.max }, (_, i) => (
                <span key={i} className={`w-3.5 h-3.5 rounded-full border ${
                  i < pin.length ? 'bg-navy border-navy' : i < grenzen.min ? 'border-gray-400' : 'border-gray-200'}`} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
              {TASTEN.map(z => (
                <Taste key={z} kennung={z} onClick={() => tippen.current(z)}>{z}</Taste>
              ))}
              <Taste kennung="anders" klein onClick={() => tippen.current('Escape')} ariaLabel="Jemand anders">
                <Undo2 size={20} />
              </Taste>
              <Taste kennung="0" onClick={() => tippen.current('0')}>0</Taste>
              <Taste kennung="zurueck" klein onClick={() => tippen.current('Backspace')} ariaLabel="Letzte Ziffer löschen">
                <Delete size={22} />
              </Taste>
            </div>
            <Button size="lg" className="w-full max-w-xs" onClick={() => void entsperren()}
              disabled={!pinBereit(pin, grenzen.min, grenzen.max)} loading={sendet} data-geraet="entsperren">
              Entsperren
            </Button>
          </div>
        )}
      </Rahmen>
      {chip && <Chipmeldung bild={chip} />}
      </>
    )
  }

  // ── Offen ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50" data-geraet="offen">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center gap-3">
          <Blocks size={20} className="text-teal-600 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-navy truncate" data-geraet="gruppe">{titel}</p>
            <p className="text-xs text-gray-500 truncate" data-geraet="wer">
              {wer ? `Entsperrt von ${wer}` : 'Entsperrt'}
            </p>
          </div>
          <Fristanzeige offenBis={offenBis} />
          <Button size="sm" variant="secondary" onClick={() => void sperren(false)} data-geraet="fertig">
            <Lock size={15} /> Fertig
          </Button>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 pt-4 pb-10 space-y-4">
        {hinweis && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5" data-geraet="hinweis">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <p className="flex-1">{hinweis}</p>
            <button type="button" className="text-xs font-semibold underline shrink-0" onClick={() => setHinweis(null)}>Gelesen</button>
          </div>
        )}
        <KitaAbrufContext.Provider value={abruf}>
          <Gruppenliste />
        </KitaAbrufContext.Provider>
      </main>
      {verdeckt && (
        // Über allem, auch über einem offenen Kinderblatt (das Fenster der Liste liegt auf 9999).
        <div data-geraet="abdeckung" aria-hidden="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000 }} className="bg-gray-50 flex items-center justify-center">
          <Lock size={28} className="text-gray-400" />
        </div>
      )}
      {chip && <Chipmeldung bild={chip} />}
    </div>
  )
}

/**
 * §392 Was das Tablet einem Kind sagt, das seinen Chip vorgehalten hat. Groß, unten, vier Sekunden lang — und ohne
 * Namen: Die Meldung steht auch auf dem gesperrten Bildschirm.
 */
function Chipmeldung({ bild }: { bild: Chipbild }) {
  const gut = bild === 'angemeldet' || bild === 'schon'
  return (
    <div data-geraet="chip" data-bild={bild} role="status" aria-live="assertive"
      style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 10001 }} className="p-4 pointer-events-none">
      <div className={`max-w-md mx-auto rounded-3xl border px-6 py-5 text-center shadow-xl ${
        gut ? 'bg-teal-600 border-teal-700 text-white' : 'bg-amber-50 border-amber-300 text-amber-950'}`}>
        <p className="text-2xl font-bold" data-geraet="chip-titel">{CHIPBILD_TEXT[bild].titel}</p>
        <p className="text-base mt-1" data-geraet="chip-text">{CHIPBILD_TEXT[bild].text}</p>
      </div>
    </div>
  )
}

function Rahmen({ kennung, children }: { kennung: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8" data-geraet={kennung}>
      <div className="w-full max-w-md bg-white rounded-3xl border border-gray-100 p-6 flex flex-col items-center gap-4 text-center">
        {children}
      </div>
    </div>
  )
}

function Taste({ kennung, klein, ariaLabel, onClick, children }: {
  kennung: string; klein?: boolean; ariaLabel?: string; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button type="button" data-geraet-taste={kennung} aria-label={ariaLabel} onClick={onClick}
      className={`h-16 rounded-2xl border border-gray-200 flex items-center justify-center active:bg-gray-100 ${
        klein ? 'bg-gray-50 text-gray-600' : 'bg-white text-navy text-2xl font-semibold'}`}>
      {children}
    </button>
  )
}

/**
 * „Sperrt in 25 s" — nur in der letzten halben Minute. Ein eigenes Stück mit
 * eigenem Takt: Tickte die ganze Seite im Sekundentakt, zeichnete sie jede
 * Sekunde die Liste der Gruppe neu.
 */
function Fristanzeige({ offenBis }: { offenBis: React.MutableRefObject<number> }) {
  const [, setTakt] = useState(0)
  useEffect(() => {
    const takt = setInterval(() => setTakt(n => n + 1), 1000)
    return () => clearInterval(takt)
  }, [])
  const f = frist(offenBis.current, Date.now())
  if (!f.warnen) return null
  return (
    <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 shrink-0 tabular-nums"
      data-geraet="frist" role="status">
      Sperrt in {f.sekunden} s
    </span>
  )
}
