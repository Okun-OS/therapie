'use client'

import { createContext, useContext } from 'react'

/**
 * §383 Wie eine Ansicht der Kita-Edition den Server fragt.
 *
 * Überall sonst ist das `fetch`. Am Gruppengerät nicht: Dort muss JEDE
 * Anfrage den Kopf der Geräteseite tragen — ohne ihn zählt der Gerätekeks
 * nichts (§382) —, und die Seite muss von jeder Antwort erfahren, ob das
 * Gerät noch offen ist.
 *
 * Die Gruppenliste soll davon nichts wissen müssen. Sie fragt über diesen
 * Abruf, und wer sie einbettet, entscheidet, WIE gefragt wird: Die Seite des
 * Tablets (`Gruppengeraet.tsx`) stellt ihren eigenen bereit; alle anderen
 * bekommen `fetch`, wie bisher.
 *
 * WAS DARAUS FOLGT
 * Eine Ansicht, die am Gruppengerät erscheinen kann, ruft `fetch` nicht mehr
 * selbst auf. Ein vergessener Aufruf ginge ohne den Kopf hinaus — an einem
 * Tablet ohne Anmeldung bekäme er 401, und in einem Browser, in dem daneben
 * jemand angemeldet ist, liefe er unter DIESER Anmeldung statt unter dem
 * Gerät. Dazu gibt es einen Wächter (`kita-geraeteseite.test.ts`).
 */
export type KitaAbruf = (pfad: string, init?: RequestInit, art?: Abrufart) => Promise<Response>

/**
 * WER HAT GEFRAGT?
 * Ein Gruppengerät bleibt fünf Minuten nach der letzten BERÜHRUNG offen. Was
 * eine Ansicht von selbst nachlädt — weil die Seite wieder sichtbar wird,
 * weil eine Uhr abgelaufen ist —, hat niemand ausgelöst und darf deshalb
 * nichts verlängern: Sonst hielte jedes Aufwecken des Tablets die Liste
 * offen, ganz ohne PIN. Solche Anfragen kennzeichnet die Ansicht mit
 * `vonSelbst`. Außerhalb des Geräts ändert das nichts.
 */
export interface Abrufart {
  vonSelbst?: boolean
}

const einfach: KitaAbruf = (pfad, init) => fetch(pfad, init)

export const KitaAbrufContext = createContext<KitaAbruf>(einfach)

export const useKitaAbruf = (): KitaAbruf => useContext(KitaAbrufContext)
