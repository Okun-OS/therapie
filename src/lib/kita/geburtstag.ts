/**
 * §351 Geburtstage — gerechnet aus dem Geburtsdatum, nirgends gespeichert.
 *
 * §1 WER SIE SIEHT
 * Die Gruppe am Tag selbst, in der Tagesliste („hat heute Geburtstag, wird
 * 5") — also nur, wer heute für das Kind da ist, mit Eintrag im
 * Zugriffsprotokoll wie für die Liste überhaupt. Die Leitung dazu die
 * nächsten Tage, um etwas vorzubereiten.
 *
 * NICHT in den Terminen: Die liest das ganze Team ohne Dienst und alle
 * Eltern der Gruppe (§346). Das Geburtsdatum eines Kindes geht andere
 * Familien nichts an — wer es teilen will, bringt Kuchen mit.
 *
 * §2 DER 29. FEBRUAR
 * In einem Jahr ohne Schalttag gilt der 1. März. Das ist nicht Geschmack,
 * sondern dieselbe Rechnung wie beim Alter (`alterAm`): Das Lebensjahr ist
 * mit dem Ablauf des 28. Februar vollendet, älter ist das Kind ab dem
 * 1. März. Zeigte die Liste den 28., stünde dort „wird 5" neben einem Kind,
 * das in jeder Auswertung dieses Tages noch 4 ist.
 */
import { alterAm, istTag } from './auswertung'

const schaltjahr = (jahr: number) => (jahr % 4 === 0 && jahr % 100 !== 0) || jahr % 400 === 0

/** Der Tag, an dem der Geburtstag in diesem Jahr gilt — „JJJJ-MM-TT". */
export function geburtstagIm(geburtsdatum: string, jahr: number): string {
  const monatTag = geburtsdatum.slice(5)
  if (monatTag === '02-29' && !schaltjahr(jahr)) return `${jahr}-03-01`
  return `${jahr}-${monatTag}`
}

/**
 * Hat das Kind an diesem Tag Geburtstag — und wie alt wird es?
 *
 * `null` ohne Geburtsdatum (es ist freiwillig), bei einem ungültigen, und am
 * Tag der Geburt selbst: „Wird 0" ist kein Geburtstag.
 */
export function geburtstagAm(geburtsdatum: string | null, tag: string): { wird: number } | null {
  if (!istTag(geburtsdatum) || !istTag(tag) || geburtsdatum >= tag) return null
  if (geburtstagIm(geburtsdatum, Number(tag.slice(0, 4))) !== tag) return null
  const wird = alterAm(geburtsdatum, tag)
  return wird && wird > 0 ? { wird } : null
}

const tagPlus = (tag: string, tage: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + tage * 86400000).toISOString().slice(0, 10)

const TAG_KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

/** Wann, in Worten: „heute", „morgen", sonst der Wochentag mit dem Tag — „Do 17.12." */
export function geburtstagWann(g: { tag: string; inTagen: number }): string {
  if (g.inTagen === 0) return 'heute'
  if (g.inTagen === 1) return 'morgen'
  const wochentag = TAG_KURZ[new Date(Date.parse(`${g.tag}T00:00:00Z`)).getUTCDay()]
  return `${wochentag} ${g.tag.slice(8, 10)}.${g.tag.slice(5, 7)}.`
}

export interface Geburtstagszeile {
  kindId: string
  vorname: string
  nachname: string
  tag: string
  wird: number
  /** 0 = heute. */
  inTagen: number
}

/**
 * Die Geburtstage von heute an, `tage` Tage weit (heute eingeschlossen),
 * nach Tag, dann nach Namen.
 *
 * Über den Jahreswechsel hinweg: Geprüft wird jeder Tag der Spanne, nicht
 * „Monat und Tag größer als heute" — sonst fehlte am 28. Dezember, wer am
 * 2. Januar Geburtstag hat.
 */
export function geburtstageAb(
  kinder: { id: string; vorname: string; nachname: string; geburtsdatum: string | null }[],
  heute: string, tage: number,
): Geburtstagszeile[] {
  const zeilen: Geburtstagszeile[] = []
  if (!istTag(heute)) return zeilen
  for (let i = 0; i <= tage; i++) {
    const tag = tagPlus(heute, i)
    for (const k of kinder) {
      const g = geburtstagAm(k.geburtsdatum, tag)
      if (g) zeilen.push({ kindId: k.id, vorname: k.vorname, nachname: k.nachname, tag, wird: g.wird, inTagen: i })
    }
  }
  return zeilen.sort((a, b) => a.inTagen - b.inTagen
    || a.vorname.localeCompare(b.vorname, 'de') || a.nachname.localeCompare(b.nachname, 'de'))
}
