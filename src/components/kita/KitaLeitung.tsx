'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Blocks, ChevronDown, ChevronRight, AlertTriangle, Loader2, RefreshCw, Check,
  UserCheck, Cake, FileSignature,
} from 'lucide-react'
import { Gruppenliste } from './Gruppenliste'
import { Kinderverwaltung } from './Kinderverwaltung'
import { KitaFristen } from './KitaFristen'
import { KitaEinstellungen } from './KitaEinstellungen'
import { KitaNachweise } from './KitaNachweise'
import { KitaBedarf } from './KitaBedarf'
import { KitaGruppenbuch } from './KitaGruppenbuch'
import { KitaTermine } from './KitaTermine'
import { KitaAbstimmungen } from './KitaAbstimmungen'
import { KitaEinwilligungen } from './KitaEinwilligungen'
import { fehlertext } from '@/lib/kita/fehlertext'
import { geburtstagWann } from '@/lib/kita/geburtstag'

/**
 * §302 Die Kita-Edition aus Sicht der Leitung: Heute, Gruppenbuch (§326),
 * Kinder, Personalbedarf, Nachweise, Einstellungen, Fristen.
 *
 * Dieselbe Ansicht für Standortleitung und Träger-Ebene. Was ein Haus für
 * sich einstellt (§307), steht auf dem dritten Reiter. Was nur der Träger
 * darf — Fristen stellen, das Zugriffsprotokoll öffnen, das Aufräumen
 * auslösen — steht auf dem vierten und wird dort von der Schnittstelle
 * entschieden, nicht von dieser Datei.
 */

interface Zahlen {
  gesamt: number; da: number; gegangen: number; abgemeldet: number; erwartet: number
  /** §306 Von den Eltern gemeldet, von der Gruppe noch nicht bestätigt. */
  gemeldet: number
  /** §307 Von den Erwarteten: wie viele schon als nicht erschienen gelten. */
  nichtErschienen: number
  /** §310 Von den Anwesenden: für wie viele die Abholung gemeldet, aber nicht bestätigt ist. */
  abholungGemeldet: number
}

interface Uebersicht {
  tag: string
  jetzt: string
  standorte: { id: string; name: string }[]
  gruppen: {
    id: string; name: string; locationId: string; zahlen: Zahlen
    bestaetigt: { uhrzeit: string; anwesend: number } | null
  }[]
  summe: Zahlen
  ohneGruppe: { id: string; vorname: string; nachname: string }[]
  /** §308 Kinder, für die eine Eintragung der Eltern auf Bestätigung wartet. */
  offeneEintragungen: { id: string; vorname: string; nachname: string; anzahl: number }[]
  /** §360 Erklärungen der Eltern zum Heimweg, über die noch nicht entschieden ist — die älteste zuerst. */
  offeneErklaerungen?: { id: string; kindId: string; vorname: string; nachname: string; sofortEntfallen: boolean }[]
  /** §351 Wer in den nächsten vierzehn Tagen Geburtstag hat — Tag und Alter, kein Geburtsdatum. */
  geburtstage?: { kindId: string; vorname: string; nachname: string; tag: string; wird: number; inTagen: number }[]
  aufgeraeumtAm: string | null
}

type Reiter = 'heute' | 'gruppenbuch' | 'termine' | 'abstimmungen' | 'einwilligungen' | 'kinder' | 'bedarf' | 'nachweise' | 'einstellungen' | 'fristen'

const datumLang = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t)).toLocaleDateString('de-DE', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  })
}

export function KitaLeitung() {
  const [reiter, setReiter] = useState<Reiter>('heute')
  const [oeffneKind, setOeffneKind] = useState<string | null>(null)

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-4xl">
      <div>
        <h1 className="text-navy font-bold text-2xl flex items-center gap-2.5">
          <Blocks size={24} className="text-teal-600" /> Kinder
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Anwesenheit, Kinderakte und Abholberechtigte — die Kita-Edition.
        </p>
      </div>

      {/* Zehn Reiter passen auf ein Telefon nicht nebeneinander — die Leiste
          lässt sich dann wischen, statt die Seite breiter zu machen. */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit max-w-full overflow-x-auto" role="tablist">
        {([
          // „Gruppenbuch" gleich nach „Heute": Es ist dieselbe Frage für einen anderen Tag.
          // §346 „Termine" vor den Kindern: Was ansteht, gehört zum Tag und nicht in die Akte.
          // §349 „Abstimmungen" gleich hinter den Terminen: Beides ist, was die Einrichtung den Eltern mitteilt —
          // das eine zum Lesen, das andere zum Antworten.
          // §367 „Einwilligungen" dahinter: das Dritte, was an die Eltern geht — nur dass es hier um ihre Unterschrift geht.
          ['heute', 'Heute'], ['gruppenbuch', 'Gruppenbuch'], ['termine', 'Termine'], ['abstimmungen', 'Abstimmungen'],
          ['einwilligungen', 'Einwilligungen'], ['kinder', 'Kinder'],
          ['bedarf', 'Personalbedarf'], ['nachweise', 'Nachweise'],
          ['einstellungen', 'Einstellungen'], ['fristen', 'Datenschutz & Fristen'],
        ] as const).map(([id, text]) => (
          <button
            key={id} role="tab" aria-selected={reiter === id} data-kita-reiter={id}
            onClick={() => setReiter(id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              reiter === id ? 'bg-white text-navy shadow-sm' : 'text-gray-500 hover:text-navy'}`}
          >
            {text}
          </button>
        ))}
      </div>

      {reiter === 'heute' && (
        <Heute onKindOeffnen={id => { setOeffneKind(id); setReiter('kinder') }} />
      )}
      {reiter === 'gruppenbuch' && <KitaGruppenbuch />}
      {reiter === 'termine' && <KitaTermine />}
      {reiter === 'abstimmungen' && <KitaAbstimmungen />}
      {reiter === 'einwilligungen' && <KitaEinwilligungen />}
      {reiter === 'kinder' && (
        <Kinderverwaltung oeffneKind={oeffneKind} onGeoeffnet={() => setOeffneKind(null)} />
      )}
      {reiter === 'bedarf' && <KitaBedarf onEinstellen={() => setReiter('einstellungen')} />}
      {reiter === 'nachweise' && <KitaNachweise />}
      {reiter === 'einstellungen' && <KitaEinstellungen />}
      {reiter === 'fristen' && <KitaFristen />}
    </div>
  )
}

function Heute({ onKindOeffnen }: { onKindOeffnen: (id: string) => void }) {
  const [daten, setDaten] = useState<Uebersicht | null>(null)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(true)
  const [offen, setOffen] = useState<string | null>(null)

  const laden = useCallback(async () => {
    setLaedt(true)
    try {
      const r = await fetch('/api/kita/uebersicht')
      const d = await r.json().catch(() => ({}))
      if (r.ok) { setDaten(d); setFehler('') }
      else setFehler(fehlertext(d, 'Die Übersicht konnte nicht geladen werden.'))
    } catch {
      setFehler('Keine Verbindung.')
    } finally {
      setLaedt(false)
    }
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!daten) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="uebersicht-leer">
        {laedt
          ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Übersicht wird geladen …</span>
          : fehler}
      </div>
    )
  }

  const mehrereStandorte = daten.standorte.length > 1
  const ortName = (id: string) => daten.standorte.find(s => s.id === id)?.name ?? ''

  return (
    <div className="space-y-4" data-kita="uebersicht">
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm text-gray-500 capitalize">{datumLang(daten.tag)}</p>
            <p className="text-xs text-gray-400">Stand {daten.jetzt}</p>
          </div>
          <button onClick={() => void laden()} aria-label="Neu laden"
            className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500">
            <RefreshCw size={16} className={laedt ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {([
            ['da', daten.summe.da, 'im Haus', 'text-teal-700 bg-teal-50'],
            ['erwartet', daten.summe.erwartet, 'fehlen noch', 'text-navy bg-gray-50'],
            ['abgemeldet', daten.summe.abgemeldet, 'abgemeldet', 'text-gray-600 bg-gray-50'],
            ['gegangen', daten.summe.gegangen, 'gegangen', 'text-gray-600 bg-gray-50'],
          ] as const).map(([kennung, zahl, text, farbe]) => (
            <div key={kennung} className={`rounded-xl p-3 ${farbe}`}>
              <p className="text-3xl font-bold tabular-nums" data-kita={`summe-${kennung}`}>{zahl}</p>
              <p className="text-xs">{text}</p>
            </div>
          ))}
        </div>
        {(daten.summe.gemeldet > 0 || daten.summe.nichtErschienen > 0 || daten.summe.abholungGemeldet > 0) && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-3"
            data-kita="summe-hinweis">
            {[
              daten.summe.gemeldet > 0
                ? `${daten.summe.gemeldet} von den Eltern gemeldet, von der Gruppe noch nicht bestätigt`
                : null,
              // §310 Diese Kinder zählen oben unter „da" — zu Recht, bis die
              // Gruppe die Abholung bestätigt. Dass eine Meldung wartet,
              // steht hier.
              // Jeder Teil muss für sich stehen können — oft ist er der einzige.
              daten.summe.abholungGemeldet > 0
                ? `${daten.summe.abholungGemeldet} ${daten.summe.abholungGemeldet === 1 ? 'Abholung' : 'Abholungen'} gemeldet, von der Gruppe noch nicht bestätigt`
                : null,
              daten.summe.nichtErschienen > 0
                ? `${daten.summe.nichtErschienen} nicht erschienen und nicht abgemeldet`
                : null,
            ].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      {daten.offeneEintragungen.length > 0 && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4" data-kita="offene-eintragungen">
          <p className="text-sm font-semibold text-teal-900 flex items-center gap-2">
            <UserCheck size={16} />
            {daten.offeneEintragungen.length === 1
              ? 'Für ein Kind wartet eine Abholperson auf Bestätigung'
              : `Für ${daten.offeneEintragungen.length} Kinder warten Abholpersonen auf Bestätigung`}
          </p>
          <p className="text-xs text-teal-900 mt-1">
            Von den Eltern eingetragen. Sie gilt erst, wenn die Einrichtung sie bestätigt hat —
            bis dahin steht sie in keiner Gruppenliste, und niemand wird an sie übergeben.
          </p>
          <div className="flex flex-wrap gap-2 mt-2.5">
            {daten.offeneEintragungen.map(k => (
              <button key={k.id} onClick={() => onKindOeffnen(k.id)} data-kita="eintragung-oeffnen"
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-900">
                {k.vorname} {k.nachname}{k.anzahl > 1 ? ` (${k.anzahl})` : ''} — prüfen
              </button>
            ))}
          </div>
        </div>
      )}

      {/*
        §360 Erklärungen der Eltern zum festen Heimweg, die auf die Einrichtung
        warten. Hier steht nur, FÜR WEN — was erklärt wurde, steht in der Akte
        des Kindes, und wer sie öffnet, steht damit im Zugriffsprotokoll.
        Vorher wartete eine Erklärung, ohne dass es in der Einrichtung jemand
        sah: Es gab die Schnittstelle, aber keine Seite.
      */}
      {(daten.offeneErklaerungen?.length ?? 0) > 0 && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4" data-kita="offene-erklaerungen">
          <p className="text-sm font-semibold text-teal-900 flex items-center gap-2">
            <FileSignature size={16} />
            {daten.offeneErklaerungen!.length === 1
              ? 'Für ein Kind wartet eine Erklärung der Eltern zum Heimweg'
              : `Für ${daten.offeneErklaerungen!.length} Kinder warten Erklärungen der Eltern zum Heimweg`}
          </p>
          <p className="text-xs text-teal-900 mt-1">
            Von Sorgeberechtigten erklärt und unterschrieben. In der Akte gilt die Erklärung erst, wenn die Einrichtung
            sie übernommen hat.
            {daten.offeneErklaerungen!.some(e => e.sofortEntfallen)
              && ' Mit „schon entfallen" markiert: Dort haben die Eltern ein „geht allein" zurückgenommen — das gilt bereits.'}
          </p>
          <div className="flex flex-wrap gap-2 mt-2.5">
            {daten.offeneErklaerungen!.map(e => (
              <button key={e.id} onClick={() => onKindOeffnen(e.kindId)} data-kita="erklaerung-oeffnen"
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-900 text-left">
                {e.vorname} {e.nachname} — prüfen
                {/* Mit einem echten Leerzeichen davor: Ein Abstand nur aus dem Stil fehlt, wo der Text vorgelesen oder kopiert wird. */}
                {e.sofortEntfallen && <>{' '}<span className="font-normal text-amber-900" data-kita="erklaerung-schon-entfallen">· schon entfallen</span></>}
              </button>
            ))}
          </div>
        </div>
      )}

      {daten.ohneGruppe.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4" data-kita="ohne-gruppe">
          <p className="text-sm font-semibold text-amber-900 flex items-center gap-2">
            <AlertTriangle size={16} />
            {daten.ohneGruppe.length === 1
              ? 'Ein Kind hat heute keine Gruppe'
              : `${daten.ohneGruppe.length} Kinder haben heute keine Gruppe`}
          </p>
          <p className="text-xs text-amber-900 mt-1">
            Ein Kind ohne Gruppe steht in keiner Tagesliste: Niemand vermisst es, wenn es
            fehlt, und niemand kann es anmelden, wenn es kommt.
          </p>
          <div className="flex flex-wrap gap-2 mt-2.5">
            {daten.ohneGruppe.map(k => (
              <button key={k.id} onClick={() => onKindOeffnen(k.id)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900">
                {k.vorname} {k.nachname} — zuordnen
              </button>
            ))}
          </div>
        </div>
      )}

      {/*
        §351 Die Geburtstage der nächsten vierzehn Tage. Unter dem, was die
        Leitung TUN muss (Eintragungen prüfen, Kinder zuordnen) — das hier
        ist zum Wissen.
      */}
      {(daten.geburtstage?.length ?? 0) > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4" data-kita="geburtstage-leitung">
          <p className="text-sm font-semibold text-navy flex items-center gap-2">
            <Cake size={16} className="text-teal-700" /> Geburtstage in den nächsten 14 Tagen
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {daten.geburtstage!.map(g => (
              <li key={g.kindId} className="flex items-baseline gap-3" data-geburtstag={g.kindId} data-in-tagen={g.inTagen}>
                <span className={`w-20 shrink-0 tabular-nums ${g.inTagen === 0 ? 'font-semibold text-teal-800' : 'text-gray-500'}`}>{geburtstagWann(g)}</span>
                <button type="button" onClick={() => onKindOeffnen(g.kindId)} className="font-semibold text-navy text-left min-w-0">
                  {g.vorname} {g.nachname}
                </button>
                <span className="text-gray-500 shrink-0">wird {g.wird}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-gray-400 mt-2">
            Aus dem Geburtsdatum in der Akte. Steht hier und in der Liste der eigenen Gruppe — nicht bei den Terminen
            und nicht vor anderen Eltern.
          </p>
        </div>
      )}

      {daten.gruppen.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">
          An diesem Standort gibt es noch keine Gruppen. Gruppen werden als Einheiten in der
          Dienstplanung angelegt — dieselben, in denen die Fachkräfte eingeplant werden.
        </div>
      )}

      <div className="space-y-2.5">
        {daten.gruppen.map(g => {
          const auf = offen === g.id
          return (
            <div key={g.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden" data-gruppe={g.id}>
              <button
                onClick={() => setOffen(auf ? null : g.id)}
                className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50"
              >
                {auf ? <ChevronDown size={18} className="text-navy shrink-0" /> : <ChevronRight size={18} className="text-gray-400 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy truncate">{g.name}</p>
                  <p className="text-xs text-gray-500">
                    {mehrereStandorte && `${ortName(g.locationId)} · `}
                    {g.zahlen.gesamt} {g.zahlen.gesamt === 1 ? 'Kind' : 'Kinder'}
                    {g.bestaetigt && (
                      <span className="text-teal-700">
                        {' · '}<Check size={11} className="inline -mt-0.5" /> {g.bestaetigt.uhrzeit} durchgezählt
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-xs font-semibold tabular-nums">
                  <span className="px-2 py-1 rounded-lg bg-teal-50 text-teal-700">{g.zahlen.da} da</span>
                  {g.zahlen.gemeldet > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800" data-kita="gruppe-gemeldet">
                      {g.zahlen.gemeldet} gemeldet
                    </span>
                  )}
                  {g.zahlen.abholungGemeldet > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800" data-kita="gruppe-abholung">
                      {g.zahlen.abholungGemeldet} Abholung gemeldet
                    </span>
                  )}
                  {g.zahlen.nichtErschienen > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800" data-kita="gruppe-nicht-erschienen">
                      {g.zahlen.nichtErschienen} nicht erschienen
                    </span>
                  )}
                  {g.zahlen.erwartet - g.zahlen.nichtErschienen > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-gray-100 text-navy">
                      {g.zahlen.erwartet - g.zahlen.nichtErschienen} fehlen
                    </span>
                  )}
                </div>
              </button>
              {auf && (
                <div className="border-t border-gray-100 bg-gray-50 p-3">
                  <Gruppenliste unitId={g.id} onAenderung={() => void laden()} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
