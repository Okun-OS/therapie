/**
 * §307 „Nicht erschienen" — wann ein Kind vermisst wird, und was dann
 * gesagt wird. Reine Rechnung, ohne Datenbank.
 *
 * DIE REGEL
 * Nicht eine Uhrzeit fürs ganze Haus, sondern der VEREINBARTE BEGINN des
 * Kindes plus eine Karenz. Ein Kind, das vertraglich ab zwölf kommt, darf um
 * neun nicht als vermisst gelten — im Hort wäre eine feste Neun-Uhr-Regel
 * sinnlos. Nur für Kinder, bei denen noch keine Betreuungszeit eingetragen
 * ist, gilt die Hausuhrzeit als Rückfall.
 *
 * WER DAS EINSTELLT
 * Die Einrichtung: ob überhaupt, mit welcher Karenz, mit welcher
 * Hausuhrzeit — und getrennt davon, ob auch die ELTERN eine Nachricht
 * bekommen. Das Zweite ist bewusst ein eigener Schalter und steht in der
 * Voreinstellung auf AUS: Eine Nachricht „Ihr Kind ist nicht angekommen"
 * geht an Menschen außerhalb des Betriebs. Bei getrennt lebenden Eltern, von
 * denen einer bringt und der andere nichts davon weiß, kann sie einen Streit
 * auslösen, der mit der Kita nichts zu tun hat. So etwas schaltet ein
 * Programm nicht von sich aus ein.
 */

import { betreuungAm, type BetreuungszeitKurz, type Tagesstand } from './tagesliste'

export interface NichtErschienenRegel {
  /** Wird ein fehlendes Kind in der Gruppenliste hervorgehoben? */
  an: boolean
  /** Minuten nach dem vereinbarten Beginn, ab denen es als nicht erschienen gilt. */
  karenzMinuten: number
  /** Rückfall für Kinder ohne eingetragene Betreuungszeit, „HH:MM". */
  hausUhrzeit: string
  /** Bekommen auch die Sorgeberechtigten eine Nachricht? */
  elternBenachrichtigen: boolean
}

export const NICHT_ERSCHIENEN_VOREINSTELLUNG: NichtErschienenRegel = {
  an: true, karenzMinuten: 60, hausUhrzeit: '09:30', elternBenachrichtigen: false,
}

/** Die Karenz lässt sich nicht auf null und nicht auf einen halben Tag stellen. */
export const KARENZ_GRENZEN = { von: 15, bis: 240 }

function minuten(uhr: string): number {
  const [h, m] = uhr.split(':').map(Number)
  return h * 60 + m
}

function alsUhrzeit(m: number): string {
  // Über Mitternacht hinaus wird nicht gerechnet: Was erst morgen fällig
  // wäre, ist heute nicht fällig.
  const x = Math.min(m, 23 * 60 + 59)
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}

/**
 * Ab welcher Uhrzeit gilt dieses Kind heute als nicht erschienen?
 * `null` heißt: heute gar nicht — die Regel ist aus, oder das Kind hat
 * heute keinen Betreuungstag.
 */
export function faelligAb(
  zeiten: BetreuungszeitKurz[], tag: string, regel: NichtErschienenRegel,
): string | null {
  if (!regel.an) return null
  if (zeiten.length === 0) return regel.hausUhrzeit
  const heute = betreuungAm(zeiten, tag)
  if (!heute) return null
  return alsUhrzeit(minuten(heute.von) + regel.karenzMinuten)
}

/**
 * Ist das Kind JETZT nicht erschienen?
 *
 * Nur „erwartet" zählt. Wer abgemeldet ist, fehlt nicht. Wer da war und
 * gegangen ist, fehlt nicht. Und wen die Eltern als „ist da" gemeldet haben,
 * den vermisst die Regel auch nicht — dort wartet eine Bestätigung, keine
 * Suche.
 */
export function istNichtErschienen(
  stand: Tagesstand, faellig: string | null, jetzt: string,
): boolean {
  return stand === 'erwartet' && faellig !== null && jetzt >= faellig
}

/** Was Eltern auf die Nachricht antworten können. */
export type Elternantwort = 'spaeter' | 'abgemeldet'

export const ELTERNANTWORT_TEXT: Record<Elternantwort, string> = {
  spaeter: 'Wir kommen später',
  abgemeldet: 'Heute nicht da',
}

/**
 * Die Nachricht an die Eltern.
 *
 * RUHIG UND OHNE VORWURF — das ist hier keine Stilfrage. Wer am Arbeitsplatz
 * eine Meldung über sein Kind bekommt, erschrickt; und der häufigste Grund
 * ist schlicht, dass jemand das Abmelden vergessen hat. Deshalb kein
 * „vermisst", kein „fehlt", kein Ausrufezeichen, und die beiden Antworten
 * stehen gleich dabei.
 *
 * MIT „SIE". Das Programm duzt die Beschäftigten — aber hier spricht die
 * Einrichtung mit Eltern, und ob eine Kita ihre Eltern duzt, entscheidet
 * sie, nicht ihre Software. „Sie" ist nie falsch; „du" kann es sein.
 */
export function nachrichtAnEltern(vorname: string): { titel: string; text: string } {
  return {
    titel: `${vorname} ist noch nicht angekommen`,
    text: `${vorname} ist heute noch nicht in der Gruppe angekommen und nicht `
      + 'abgemeldet. Kommen Sie später, oder bleibt '
      + `${vorname} heute zu Hause? Ein Tipp in der App genügt.`,
  }
}
