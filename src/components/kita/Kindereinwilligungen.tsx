'use client'

import { FileSignature } from 'lucide-react'
import { einwilligungInWorten, standInWorten, type Antwort, type Stand } from '@/lib/kita/einwilligung'

/**
 * §371 Die Einwilligungen in der Akte des Kindes — nur zum Lesen.
 *
 * §1 WAS HIER STEHT
 * Je Thema, wonach die Einrichtung fragt: was für DIESES Kind gilt — und
 * woraus. Zuerst die Antworten, die zählen (je sorgeberechtigtem Menschen
 * seine neueste), und wer noch nicht geantwortet hat. Darunter, zugeklappt,
 * was davor war: das Ja vor dem Widerruf, die Antwort von jemandem, der
 * nicht mehr als sorgeberechtigt eingetragen ist. Der Träger muss nachweisen
 * können, dass eingewilligt WAR (Art. 7 Abs. 1 DSGVO); bis §371 stand das
 * nur in der Auskunft.
 *
 * §2 KEIN KNOPF
 * Niemand in der Einrichtung trägt eine Antwort ein (§366) — auch hier
 * nicht. Der Abschnitt hat nichts zum Antippen außer dem Aufklappen;
 * angelegt, geändert und beendet werden Themen im Reiter „Einwilligungen".
 *
 * §3 WONACH NICHT MEHR GEFRAGT WIRD
 * Ein beendetes Thema steht nur da, wenn es für dieses Kind eine Antwort
 * dazu gibt — mit „beendet am" und ohne Stand: Es gilt für kein Kind mehr.
 * Ist die Betreuung des Kindes beendet, gilt dasselbe für jedes Thema. Der
 * Server entscheidet das (`stand: null`); diese Seite rechnet nichts nach.
 *
 * §4 WOHER DIE DATEN KOMMEN — UND VON WANN SIE SIND
 * Mit der Akte, in EINER Anfrage (`GET /api/kita/kinder/[id]`): Das Öffnen
 * steht einmal im Zugriffsprotokoll. Die Akte lädt, wenn sie geöffnet wird,
 * und nachdem in ihr etwas gespeichert wurde — NICHT von selbst und nicht bei
 * der Rückkehr in die App. Bleibt sie offen, während eine Mutter widerruft,
 * steht hier weiter „eingewilligt". Deshalb sagt der Abschnitt, von wann sein
 * Stand ist (`geladenUm`), und wie man den von jetzt bekommt.
 *
 * In der ersten Fassung dieses Kommentars stand, die Akte lade bei der
 * Rückkehr in die App neu. Das war angenommen, nicht nachgesehen — so lädt
 * die Tagesliste der Gruppe, die Akte nicht. Ob sie es soll, ist offen
 * (STAND.md, §373): Jedes Laden der Akte steht im Zugriffsprotokoll, und sie
 * hat fünf Abschnitte mit Eingabefeldern, die ein Nachladen überstehen müssen.
 */

export interface EinwilligungInAkte {
  themaId: string
  titel: string
  text: string
  fuerGruppe: boolean
  seit: string
  beendetAm: string | null
  /** `null`: Dazu wird nichts mehr geführt (§3). */
  stand: Stand | null
  /** Alle Antworten, die älteste zuerst. `zaehlt`: Aus ihr ergibt sich der Stand. */
  antworten: { name: string | null; antwort: Antwort; widerruf: boolean; zaehlt: boolean; am: string }[]
  ohneAntwort: { name: string | null; zugang: boolean }[]
}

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
const STAND_FARBE: Record<Stand, string> = {
  ja: 'bg-teal-50 text-teal-800',
  nein: 'bg-rose-50 text-rose-800',
  offen: 'bg-amber-50 text-amber-900',
}
/** 44 Punkte hoch: Die Zeile zum Aufklappen wird auch am Telefon angetippt. */
const AUFKLAPPEN = 'cursor-pointer text-xs font-semibold text-gray-600 py-3.5'

export function Kindereinwilligungen({ vorname, einwilligungen, beendet, geladenUm }: {
  vorname: string
  /** Wie die Akte sie liefert: erst, wonach gefragt wird, dann, was war. */
  einwilligungen: EinwilligungInAkte[]
  /** Die Betreuung ist beendet: Für das Kind wird nichts mehr geführt. */
  beendet: boolean
  /** Wann die Akte zuletzt geladen wurde (§4) — `null`, solange das nicht feststeht. */
  geladenUm: string | null
}) {
  return (
    <section className="space-y-3" data-kita="akte-einwilligungen">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <FileSignature size={13} /> Einwilligungen
      </h3>
      <p className="text-xs text-gray-500" data-kita="akte-einwilligungen-erklaerung">
        {beendet
          ? `Die Betreuung ist beendet — für ${vorname} wird nicht mehr gefragt. Was geantwortet wurde, bleibt als Nachweis stehen.`
          : `Wozu die Eltern für ${vorname} eingewilligt haben. Antworten können nur sie, in ihrem Zugang — hier lässt sich nichts eintragen.`}
      </p>
      {/* §4 Nur solange noch jemand antworten kann: Ist die Betreuung beendet, ändert sich hier nichts mehr. */}
      {!beendet && geladenUm && (
        <p className="text-xs text-gray-500" data-kita="akte-einwilligungen-stand">
          Stand vom {zeitpunkt(geladenUm)} Uhr. Was Eltern danach antworten, steht hier, wenn die Akte neu geöffnet wird.
        </p>
      )}

      {einwilligungen.length === 0
        ? (
          <p className="text-sm text-gray-500" data-kita="akte-einwilligungen-leer">
            {beendet ? `Für ${vorname} hat nie jemand geantwortet.` : 'Die Einrichtung fragt im Augenblick nach nichts.'}
          </p>
        )
        : (
          <ul className="space-y-2.5">
            {einwilligungen.map(e => <Thema key={e.themaId} e={e} />)}
          </ul>
        )}
    </section>
  )
}

function Thema({ e }: { e: EinwilligungInAkte }) {
  const gefuehrt = e.stand !== null
  const zaehlen = e.antworten.filter(a => a.zaehlt)
  const frueher = e.antworten.filter(a => !a.zaehlt)
  return (
    <li className="rounded-xl border border-gray-200 px-3.5 py-3" data-kita="akte-einwilligung" data-thema={e.themaId}>
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <p className={`font-semibold break-words min-w-0 ${gefuehrt ? 'text-navy' : 'text-gray-600'}`}>{e.titel}</p>
        <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${e.stand ? STAND_FARBE[e.stand] : 'bg-gray-100 text-gray-600'}`}
          data-kita="akte-einwilligung-stand">
          {e.stand ? standInWorten(e.stand) : e.beendetAm ? `beendet am ${tag(e.beendetAm)}` : 'wird nicht mehr geführt'}
        </span>
      </div>
      {gefuehrt && (
        <p className="text-xs text-gray-500 mt-0.5">
          wird gefragt seit {tag(e.seit)}
          {e.fuerGruppe && <span className="font-semibold text-teal-800" data-kita="akte-einwilligung-gruppe"> · Die Gruppe sieht, ob eingewilligt ist.</span>}
        </p>
      )}

      <details>
        <summary className={AUFKLAPPEN}>Wozu genau? — den Text lesen</summary>
        <p className="mb-2 text-sm text-navy whitespace-pre-line break-words rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
          data-kita="akte-einwilligung-text">
          {e.text}
        </p>
      </details>

      {gefuehrt && (
        <ul className="space-y-0.5 text-sm" data-kita="akte-einwilligung-gilt">
          {zaehlen.map((a, i) => <Antwortzeile key={`z${i}`} a={a} />)}
          {e.ohneAntwort.map((o, i) => (
            <li key={`o${i}`} className="text-gray-600 break-words" data-kita="akte-einwilligung-ohne">
              <span className="font-semibold">{o.name ?? 'Ein Elternteil'}</span>:{' '}
              {o.zugang ? 'noch keine Antwort' : 'hat keinen Zugang für Eltern — kann hier nicht antworten'}
            </li>
          ))}
          {zaehlen.length === 0 && e.ohneAntwort.length === 0 && (
            <li className="text-gray-600" data-kita="akte-einwilligung-niemand">
              Für dieses Kind ist niemand als sorgeberechtigt eingetragen — es kann niemand antworten.
            </li>
          )}
        </ul>
      )}

      {frueher.length > 0 && (gefuehrt
        ? (
          <details data-kita="akte-einwilligung-frueher">
            <summary className={AUFKLAPPEN}>
              {frueher.length === 1 ? 'Eine frühere Antwort' : `${frueher.length} frühere Antworten`} — {frueher.length === 1 ? 'sie zählt' : 'sie zählen'} nicht mehr
            </summary>
            <ul className="space-y-0.5 text-sm mb-1">
              {frueher.map((a, i) => <Antwortzeile key={`f${i}`} a={a} blass />)}
            </ul>
          </details>
        )
        : (
          // §3 Wird nichts mehr geführt, zählt keine mehr — dann stehen sie offen da: Sie sind, was bleibt.
          <ul className="space-y-0.5 text-sm" data-kita="akte-einwilligung-frueher">
            {frueher.map((a, i) => <Antwortzeile key={`f${i}`} a={a} blass />)}
          </ul>
        ))}
    </li>
  )
}

function Antwortzeile({ a, blass = false }: { a: EinwilligungInAkte['antworten'][number]; blass?: boolean }) {
  return (
    <li className={`break-words ${blass ? 'text-gray-600' : 'text-gray-800'}`} data-kita="akte-einwilligung-antwort">
      <span className="font-semibold">{a.name ?? 'Ein Elternteil'}</span>: {einwilligungInWorten(a.antwort, a.widerruf)}
      <span className="text-gray-500"> · {zeitpunkt(a.am)}</span>
    </li>
  )
}
