/**
 * §300 Das Löschkonzept der Kita-Edition: Zahlen bleiben, Namen gehen.
 *
 * WARUM EIN EIGENES UND NICHT DAS DER BESCHÄFTIGTEN
 * `dsgvo-katalog.ts` rechnet ab dem Austritt einer Person und kennt
 * Lohnkonten, Beitragsunterlagen und Arbeitszeitnachweise. Kinder haben
 * nichts davon. Sie haben eine andere Rechtsgrundlage (Betreuungsvertrag;
 * Dokumentationspflicht nach §47 Abs. 2 SGB VIII), andere Fristen und andere
 * Auskunftsberechtigte — das Kind selbst, vertreten durch die
 * Sorgeberechtigten. Beides in einen Katalog zu zwängen hieße, dass die
 * Auskunft eines Mitarbeiters nach Kinderdaten sucht und umgekehrt.
 *
 * DER GRUNDSATZ
 * Der Wunsch war, die Anwesenheiten dauerhaft zu behalten. Das geht mit
 * Namen nicht — Art. 5 Abs. 1 lit. e DSGVO, wörtlich: Daten müssen „in einer
 * Form gespeichert werden, die die IDENTIFIZIERUNG der betroffenen Personen
 * nur so lange ermöglicht, wie es für die Zwecke … erforderlich ist".
 * Begrenzt ist also nicht, wie lange es Daten gibt, sondern wie lange sie
 * jemandem zuzuordnen sind. Daraus:
 *
 *     WER wann da war       → die Frist aus §47 Abs. 2 SGB VIII, dann weg
 *     WIE VIELE da waren    → dauerhaft (`KitaTagesbelegung`)
 *     WAS die Gruppe sich notiert hat → dieselbe Frist, dann weg
 *                             (`KitaGruppenbuchnotiz`, §326): Freitext lässt
 *                             sich nicht zu einer Zahl machen
 *     WIE die Gruppen besetzt waren → dauerhaft, als Zahl je Gruppe und Tag
 *                             (`KitaBesetzungstag`, §325) — festgeschrieben,
 *                             BEVOR hier etwas ausgedünnt wird
 *
 * WIE DIE FRIST GEZÄHLT WIRD
 * Je AUFZEICHNUNG, nicht je Kind: Ein Aufenthalt aus dem Jahr J bleibt bis
 * zum Ablauf des Jahres J + Frist. Ein Kind, das sechs Jahre in der
 * Einrichtung ist, verliert also die Namenszuordnung seines ersten Jahres,
 * während es noch betreut wird — das ist gewollt, und es ist genau das, was
 * die Speicherbegrenzung meint. §47 verlangt „mindestens" fünf Jahre; das
 * Kalenderjahresende ist die vorsichtige Lesart dieser Mindestfrist.
 *
 * Die Frist ist je Träger einstellbar, aber nie unter fünf Jahre: Wo kein
 * Gesetz sie setzt, legt sie „die KiTa-Leitung gemeinsam mit dem Träger"
 * fest (Berliner Datenschutzwegweiser für Kitas, abgerufen 07.12.2026).
 */

import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { getOrgSettings } from '../okun-platform-entities'
import { kitaEntschluesseln } from './kinderschluessel'
import { besetzungAllerHaeuserFestschreiben } from './personalbedarf'
import { zeitenAus } from './betreuungszeit'
import { wertText, type Feldart } from './aktenfelder'
import { aktenfelderSperren } from './aktenfelderdaten'
import { TERMIN } from './termine'
import { ABSTIMMUNG, antwortAus, antwortInWorten } from './abstimmung'
import { abstimmungenSperren, fragenAus } from './abstimmungsdaten'
import { erklaerungInWorten, statusInWorten, wocheAusInhalt } from './erklaerung'
import { einwilligungInWorten, widerrufe } from './einwilligung'
import { WOCHENTAG_NAMEN } from './heimweg'
import { AUSGESCHALTET } from './geraetedaten'
import { inhaltLesen, vorfallStichtag } from './vorfall'

/** Die Untergrenze aus §47 Abs. 2 SGB VIII — „mindestens fünfjährige Aufbewahrung". */
export const MINDEST_AUFBEWAHRUNG_JAHRE = 5

/** Wie lange Kontakte nach dem Betreuungsende noch stehen bleiben, in Tagen. */
export const KONTAKT_NACHLAUF_TAGE = 30

export type KinderBehandlung = 'loeschen' | 'anonymisieren'

export interface KinderDatenart {
  id: string
  bezeichnung: string
  /** Was Eltern darunter verstehen — kein Tabellenname. */
  beschreibung: string
  modelle: string[]
  behandlung: KinderBehandlung
  /** Wann es geschieht, im Klartext. */
  wann: string
  grundlage?: string
  begruendung: string
}

export const KINDER_DATENARTEN: KinderDatenart[] = [
  {
    id: 'anwesenheit',
    bezeichnung: 'Anwesenheiten',
    beschreibung: 'Wann Ihr Kind gekommen und gegangen ist, wer es abgeholt hat — und wie es '
      + 'erfasst wurde: von der Einrichtung, von Ihnen in der App oder von Ihnen am Türschild, '
      + 'oder ob die Einrichtung es nachgetragen hat.',
    modelle: ['KindAufenthalt'],
    behandlung: 'anonymisieren',
    wann: 'Nach Ablauf der Aufbewahrungsfrist — mindestens fünf Jahre nach '
      + 'Ende des Jahres, aus dem der Eintrag stammt. Eine Meldung, die Sie '
      + 'selbst gemacht haben und die die Einrichtung nie bestätigt hat, schon '
      + 'nach der Protokollfrist (Voreinstellung 90 Tage).',
    grundlage: '§47 Abs. 2 SGB VIII (Dokumentation zur Belegung, mindestens fünf Jahre)',
    begruendung:
      'Die Einrichtung muss Unterlagen zur Belegung mindestens fünf Jahre '
      + 'aufbewahren. Danach bleibt nur die Zahl der anwesenden Kinder je '
      + 'Gruppe und Tag — ohne dass sie Ihrem Kind zuzuordnen wäre. Was nie '
      + 'bestätigt wurde, gehört nicht zur Belegung: Es wird nicht mitgezählt '
      + 'und nicht fünf Jahre aufbewahrt.',
  },
  {
    id: 'abmeldungen',
    bezeichnung: 'Abmeldungen',
    beschreibung: 'Tage, an denen Ihr Kind abgemeldet war — und der Grund, falls Sie einen genannt haben.',
    modelle: ['KindAbwesenheit'],
    behandlung: 'loeschen',
    wann: 'Der Grund mit dem Ende der Betreuung; die Abmeldung selbst mit '
      + 'den Anwesenheiten desselben Jahres.',
    begruendung:
      'Ein Grund ist freiwillig und oft ein Gesundheitsdatum — für ihn gibt '
      + 'es nach der Betreuung keinen Zweck mehr. Die Abmeldung selbst gehört '
      + 'zum Bild der Belegung und folgt deren Frist.',
  },
  {
    id: 'kontakte',
    bezeichnung: 'Kontakte und Vollmachten',
    beschreibung: 'Sorgeberechtigte, Abholberechtigte und Notfallkontakte mit Namen und Telefonnummern.',
    modelle: ['KindKontakt'],
    behandlung: 'loeschen',
    wann: `${KONTAKT_NACHLAUF_TAGE} Tage nach dem Ende der Betreuung.`,
    begruendung:
      'Nach der Betreuung holt niemand mehr ab und niemand muss mehr '
      + 'angerufen werden. Die Tage Nachlauf fangen ein versehentlich '
      + 'eingetragenes Enddatum auf, bevor Namen und Nummern verloren sind.',
  },
  {
    id: 'stammdaten',
    bezeichnung: 'Stammdaten des Kindes',
    beschreibung: 'Name, Gruppe, vereinbarte Betreuungszeiten — auch die früher vereinbarten — und Hinweise für die Gruppe.',
    // §327 `KindBetreuungsstand`: was vor einer Änderung der Betreuungszeiten galt.
    modelle: ['Kind', 'KindGruppe', 'KindBetreuungszeit', 'KindBetreuungsstand'],
    behandlung: 'loeschen',
    // §394 Hier stand nur die Anwesenheit. Seit es Aufzeichnungen über Erste Hilfe gibt, halten auch sie den
    // Namen fest: Ein Eintrag im Verbandbuch ohne das Kind dazu wäre eine Pflichtaufzeichnung über niemanden.
    wann: 'Die Hinweise mit dem Ende der Betreuung; der Rest, sobald keine '
      + 'namentlichen Anwesenheiten und keine Aufzeichnungen über Erste Hilfe mehr aufzubewahren sind.',
    begruendung:
      'Solange Anwesenheiten mit Namen oder Aufzeichnungen über Erste Hilfe aufbewahrt werden müssen, muss es den '
      + 'Namen dazu geben. Mit der letzten namentlichen Aufzeichnung entfällt '
      + 'auch der Zweck der Stammdaten.',
  },
  {
    id: 'aktenfelder',
    bezeichnung: 'Weitere Angaben in der Akte',
    beschreibung: 'Angaben, die Ihre Einrichtung zusätzlich führt — etwa eine Schwimmerlaubnis oder die '
      + 'Krankenkasse. Welche das sind, legt der Träger fest. Bei besonders geschützten Angaben '
      + '(Gesundheit, Religion, Herkunft) steht dabei, worauf sie beruhen: auf Ihrer Einwilligung, mit dem '
      + 'Tag, an dem Sie sie erteilt haben, oder auf einem Gesetz.',
    // §328 Die Felder selbst (`KitaAktenfeld`) sind keine Daten eines Kindes — nur die Einträge.
    modelle: ['KindAktenwert'],
    behandlung: 'loeschen',
    wann: 'Mit dem Ende der Betreuung. Streicht der Träger ein Feld, gehen alle Einträge dazu sofort.',
    begruendung:
      'Die weiteren Angaben dienen der Betreuung des Kindes. Mit deren Ende entfällt ihr Zweck — wie bei '
      + 'den Hinweisen für die Gruppe, und aus demselben Grund: In ihnen kann Gesundheitliches stehen. '
      + 'Aufzubewahren ist davon nichts; die Unterlagen über die Belegung (§47 Abs. 2 SGB VIII) kommen '
      + 'ohne sie aus.',
  },
  {
    id: 'heimweg',
    bezeichnung: 'Der feste Heimweg',
    beschreibung: 'Was für einen Wochentag fest vereinbart ist: dass Ihr Kind zu einer Uhrzeit allein geht oder '
      + 'abgeholt wird — mit dem Hinweis dazu, falls einer eingetragen ist.',
    // §351 Eine Zeile je Kind und Wochentag.
    modelle: ['KindHeimweg'],
    behandlung: 'loeschen',
    wann: 'Mit dem Ende der Betreuung.',
    begruendung:
      'Die Vereinbarung sagt der Gruppe, wen sie wann losschickt. Mit dem Ende der Betreuung schickt sie '
      + 'niemanden mehr los — der Zweck entfällt am selben Tag, wie bei den Hinweisen für die Gruppe. '
      + 'Aufzubewahren ist davon nichts: Was an einem Tag wirklich geschah (wann das Kind ging, wer es '
      + 'abgeholt hat), steht bei der Anwesenheit und folgt deren Frist.',
  },
  {
    id: 'chip',
    bezeichnung: 'Der Chip',
    beschreibung: 'Dass Ihr Kind einen Chip hat, mit dem es sich in seiner Gruppe selbst anmelden kann — seit wann, '
      + 'und auf welche vier Zeichen seine Nummer endet. Die Nummer selbst speichern wir nicht, nur ein Siegel, an '
      + 'dem wir sie wiedererkennen. Auf dem Chip steht nichts über Ihr Kind.',
    // §390 Höchstens eine Zeile je Kind.
    modelle: ['KindChip'],
    behandlung: 'loeschen',
    wann: 'Sofort, wenn der Chip verloren geht, zurückgegeben oder durch einen anderen ersetzt wird — spätestens mit '
      + 'dem Ende der Betreuung.',
    begruendung:
      'Der Chip dient allein dazu, dass sich ein Kind selbst anmelden kann. Ein Chip, den das Kind nicht mehr hat, '
      + 'darf niemanden mehr anmelden — deshalb geht die Zuordnung im selben Augenblick, und sie wird nicht '
      + '„gesperrt" weitergeführt. Aufzubewahren ist davon nichts: Wann ein Kind kam und ging, steht bei der '
      + 'Anwesenheit und folgt deren Frist.',
  },
  {
    id: 'vorfaelle',
    bezeichnung: 'Vorfälle und Erste Hilfe',
    beschreibung: 'Wenn Ihrem Kind in der Einrichtung Erste Hilfe geleistet wurde: wann und wo es geschah, was '
      + 'geschehen ist, welche Verletzung zu sehen war, wie geholfen wurde, ob eine ärztliche Behandlung nötig war '
      + '— und wann festgehalten wurde, dass Sie informiert sind. Dazu, was später nachgetragen wurde. Wurde ein '
      + 'Eintrag zurückgezogen (etwa weil er versehentlich bei Ihrem Kind stand), ist sein Inhalt gelöscht. Stehen '
      + 'bleibt, wann er geschrieben und wann er zurückgezogen wurde, und die Begründung der Einrichtung dafür — '
      + 'die nennt diese Auskunft nicht, weil sie ein anderes Kind betreffen kann; die Einrichtung erläutert sie '
      + 'Ihnen auf Nachfrage.',
    // §394 Das Verbandbuch: ein Eintrag je Vorfall, die Nachträge darunter.
    modelle: ['KindVorfall', 'KindVorfallNachtrag'],
    behandlung: 'loeschen',
    wann: 'Mit dem Ablauf des fünften Jahres nach dem Jahr des Vorfalls — auch wenn die Betreuung vorher endet.',
    grundlage: '§ 24 Abs. 6 DGUV Vorschrift 1 (jede Erste-Hilfe-Leistung ist aufzuzeichnen, fünf Jahre)',
    begruendung:
      'Jede Erste-Hilfe-Leistung ist aufzuzeichnen und die Aufzeichnung fünf Jahre aufzubewahren — für den Fall, '
      + 'dass sich später Folgen zeigen und die Unfallversicherung fragt, was geschehen ist. Das ist eine Pflicht '
      + 'der Einrichtung; sie hängt nicht an Ihrer Einwilligung. Nach den fünf Jahren gibt es für einen Eintrag '
      + 'keinen Zweck mehr, und er wird gelöscht.',
  },
  {
    id: 'erklaerungen',
    bezeichnung: 'Erklärungen zum Heimweg',
    beschreibung: 'Was Sie im Elternbereich zum festen Heimweg erklärt haben: die Woche, der Satz, unter den Sie '
      + 'Ihren Namen gesetzt haben, Ihr Name und der Zeitpunkt — und was die Einrichtung daraus gemacht hat: '
      + 'übernommen, oder mit einem Satz abgelehnt.',
    /*
     * §356 DREI FRISTEN, WEIL ES DREI VERSCHIEDENE DINGE SIND
     *
     *   übernommen       der Nachweis, auf den sich die Einrichtung stützt,
     *                    wenn sie ein Kind allein gehen lässt. Bei §351 lag
     *                    er auf Papier beim Träger, und das Programm musste
     *                    nichts aufbewahren. Jetzt IST das Programm die
     *                    Ablage — löschte es den Nachweis mit dem Ende der
     *                    Betreuung, gäbe es ihn nirgends mehr. Er bleibt
     *                    deshalb so lange wie das, was er belegt: die
     *                    namentliche Anwesenheit („ging um 15:02 allein").
     *   nie übernommen   war nie die Grundlage von etwas.
     *   noch offen       kann nach dem Ende der Betreuung nicht mehr
     *                    übernommen werden.
     */
    modelle: ['KindErklaerung'],
    behandlung: 'loeschen',
    wann: 'Eine Erklärung, die die Einrichtung übernommen hat: zusammen mit den Stammdaten Ihres Kindes — sobald '
      + 'keine namentlichen Aufzeichnungen mehr aufzubewahren sind. Eine, die nicht übernommen wurde (abgelehnt, '
      + 'zurückgezogen oder durch eine neuere ersetzt): nach der eingestellten Protokollfrist (Voreinstellung '
      + '90 Tage). Eine, über die bis zum Ende der Betreuung nicht entschieden wurde: mit dem Ende der Betreuung.',
    begruendung:
      'Eine übernommene Erklärung belegt, dass Ihr Kind allein gehen durfte. Solange mit Namen aufbewahrt wird, '
      + 'wann es gegangen ist, muss sich auch belegen lassen, dass Sie es so erklärt hatten — der Zettel, der '
      + 'sonst beim Träger läge, liegt hier. Was nie übernommen wurde, war nie die Grundlage von etwas: Es '
      + 'bleibt nur so lange, wie sich nachvollziehen lassen soll, was eingereicht und entschieden wurde. Eine '
      + 'Pflicht, Erklärungen aufzubewahren, gibt es nicht — die Fristen sind gesetzt, nicht aus einem Gesetz '
      + 'hergeleitet.',
  },
  {
    id: 'einwilligungen',
    bezeichnung: 'Einwilligungen',
    beschreibung: 'Was Sie im Elternbereich auf eine Frage der Einrichtung nach Ihrer Einwilligung geantwortet '
      + 'haben — zum Beispiel zu Fotos im Gruppenraum: ob Sie eingewilligt, nicht eingewilligt oder widerrufen '
      + 'haben, der Satz dazu, Ihr Name und der Zeitpunkt.',
    /*
     * §366 Das THEMA (`KitaEinwilligungsthema`) ist eine Frage des Hauses an
     * alle Eltern und steht in keiner Auskunft — wie ein Termin oder eine
     * Abstimmung. Die ANTWORT ist ein Datum des Kindes und steht hier.
     *
     * EINE FRIST, NICHT DREI wie bei den Erklärungen zum Heimweg: Dort gibt
     * es Erklärungen, auf die sich nie jemand gestützt hat (nie übernommen).
     * Hier gilt jede Antwort von dem Augenblick an, in dem sie gegeben ist —
     * und auch das Nein und der Widerruf sind Nachweise: Sie belegen, ab
     * wann etwas NICHT mehr erlaubt war. Eine Antwort wird deshalb nie
     * einzeln gelöscht, auch nicht, wenn die Einrichtung das Thema beendet
     * oder das Konto nicht mehr sorgeberechtigt ist.
     */
    modelle: ['KindEinwilligung'],
    behandlung: 'loeschen',
    wann: 'Zusammen mit den Stammdaten Ihres Kindes — sobald keine namentlichen Aufzeichnungen mehr aufzubewahren '
      + 'sind. Das gilt für jede Antwort: auch für eine widerrufene und für eine zu einem Thema, nach dem die '
      + 'Einrichtung nicht mehr fragt.',
    begruendung:
      'Mit Ihrer Einwilligung belegt die Einrichtung, dass sie etwas durfte; mit Ihrem Nein oder Ihrem Widerruf '
      + 'lässt sich belegen, ab wann sie es nicht mehr durfte. Wo eine Einwilligung die Verarbeitung von Daten '
      + 'trägt — bei Fotos etwa —, muss die Einrichtung sie nachweisen können (Art. 7 Abs. 1 DSGVO). Wie lange, '
      + 'steht dort nicht: Die Antworten bleiben so lange wie die Stammdaten Ihres Kindes, damit sich für die '
      + 'ganze Zeit der Betreuung nachsehen lässt, was galt. Diese Frist ist gesetzt, nicht aus einem Gesetz '
      + 'hergeleitet.',
  },
  {
    id: 'geraete',
    bezeichnung: 'Geräte für Mitteilungen',
    beschreibung: 'Auf welchen Geräten Sie die Mitteilungen des Elternbereichs eingeschaltet haben: je Gerät die '
      + 'Adresse, unter der der Mitteilungsdienst Ihres Browsers es erreicht, und der Tag, an dem Sie es '
      + 'eingeschaltet haben.',
    /*
     * §375 Kein Datum des Kindes, sondern eines des KONTOS. In der Auskunft
     * zu einem Kind steht deshalb nur, auf wie vielen Geräten seine
     * Sorgeberechtigten Mitteilungen eingeschaltet haben und seit wann —
     * nicht, wer von ihnen, und nicht die Adresse (`AUSKUNFT_LESER`). Die
     * eigenen Geräte sieht jede:r im Elternbereich; dort lassen sie sich
     * auch ausschalten.
     *
     * Im Betrieb gehen die Zeilen an den drei Stellen, an denen ihr Zweck
     * endet (`geraetAusschalten`, `sendeAnEltern`, `elternkontoAufraeumen`).
     * Der Tageslauf ist das Netz darunter (`kitaAufraeumen`), und mit dem
     * Träger gehen alle (`kitaDatenEntfernen`).
     */
    modelle: ['KitaElterngeraet'],
    behandlung: 'loeschen',
    wann: 'Sofort, wenn Sie die Mitteilungen auf dem Gerät ausschalten; sobald der Mitteilungsdienst meldet, dass '
      + 'es das Gerät nicht mehr gibt; und wenn an Ihrem Zugang kein Kind mehr hängt.',
    begruendung:
      'Die Adresse hat einen einzigen Zweck: Ihnen einen Hinweis aufs Gerät zu schicken. Den Inhalt eines '
      + 'Hinweises kann nur Ihr Gerät lesen; der Mitteilungsdienst Ihres Browsers (je nach Browser Google, Mozilla, '
      + 'Apple oder Microsoft) erfährt, dass und wann ein Hinweis kam, nicht, was darin stand. Namen stehen in '
      + 'keinem Hinweis.',
  },
  {
    id: 'zugriffe',
    bezeichnung: 'Zugriffsprotokoll',
    // §385 Der zweite Halbsatz: Seit §382 steht in einer Zeile auch, an welchem Gruppengerät etwas geöffnet wurde.
    beschreibung: 'Wer aus der Einrichtung wann die Daten Ihres Kindes geöffnet hat — und an welchem Gruppengerät, wenn es an einem geschah.',
    modelle: ['KitaZugriff'],
    behandlung: 'loeschen',
    wann: 'Nach der eingestellten Protokollfrist (Voreinstellung 90 Tage).',
    begruendung:
      'Das Protokoll dient dazu, einen Missbrauch nachweisen zu können. Es '
      + 'zeichnet zugleich das Verhalten von Beschäftigten auf — deshalb '
      + 'bleibt es nur kurz.',
  },
  {
    id: 'meldungen',
    bezeichnung: 'Meldungen „nicht erschienen"',
    beschreibung: 'Dass Ihr Kind an einem Tag weder angekommen noch abgemeldet war, '
      + 'ob Sie darüber benachrichtigt wurden und was Sie geantwortet haben.',
    modelle: ['KindMeldung'],
    behandlung: 'loeschen',
    wann: 'Nach der eingestellten Protokollfrist (Voreinstellung 90 Tage).',
    begruendung:
      'Die Meldung hat ihren Zweck am selben Tag erfüllt: Die Gruppe wusste '
      + 'Bescheid, und Sie konnten antworten. Danach dient sie nur noch dazu, '
      + 'nachvollziehen zu können, ob und wann nachgefragt wurde — dafür '
      + 'genügt dieselbe kurze Frist wie beim Zugriffsprotokoll.',
  },
  {
    id: 'gruppenbuch',
    bezeichnung: 'Notizen im Gruppenbuch',
    beschreibung: 'Was sich die Gruppe zu einem Tag notiert hat — ein Ausflug, ein Handwerker im Haus, '
      + 'ein Elternabend. Zur Gruppe und zum Tag, nicht zu einem einzelnen Kind; dazu der Name der '
      + 'Person, die es geschrieben hat.',
    /*
     * KEIN Modell am Kind: Eine Notiz gehört zu einer Gruppe und einem Tag
     * (`KitaGruppenbuchnotiz` hat keine `kindId`). Deshalb steht sie in keiner
     * Auskunft zu einem Kind — das Programm kann nicht wissen, ob in einem
     * freien Satz doch eines gemeint ist. Es fragt beim Schreiben nach, wenn
     * der Nachname eines Kindes der Gruppe im Text steht (§326); mehr als
     * nachfragen kann es nicht. Dass die Notizen trotzdem auf jedem Weg
     * verschwinden, halten eigene Prüfungen fest (`kita-loeschkonzept.test.ts`,
     * „Notizen im Gruppenbuch").
     */
    modelle: [],
    behandlung: 'loeschen',
    wann: 'Mit den Anwesenheiten desselben Jahres — nach Ablauf der Aufbewahrungsfrist. '
      + 'Wird eine Notiz zurückgezogen, ist ihr Text sofort gelöscht.',
    grundlage: '§47 Abs. 2 SGB VIII (Aufzeichnungen über den Betrieb der Einrichtung, mindestens fünf Jahre) — '
      + 'ob das Gruppenbuch dazu zählt, entscheidet der Träger',
    begruendung:
      'Das Gruppenbuch ist eine Aufzeichnung über den Betrieb der Einrichtung und folgt deshalb der Frist '
      + 'der Anwesenheiten. Anders als von einer Anwesenheit bleibt von einer Notiz keine Zahl: Ein freier '
      + 'Satz lässt sich nicht anonymisieren, also geht er ganz.',
  },
  {
    id: 'termine',
    bezeichnung: 'Termine der Einrichtung',
    beschreibung: 'Was die Einrichtung für ein Haus oder einzelne Gruppen ankündigt — ein Elternabend, ein Fest, '
      + 'ein Ausflug, eine AG. Zum Haus oder zur Gruppe, nicht zu einem einzelnen Kind; dazu, wer aus der '
      + 'Einrichtung den Termin angelegt und zuletzt geändert hat.',
    /*
     * §346 KEIN Modell am Kind — wie bei den Notizen im Gruppenbuch: Ein
     * Termin (`KitaTermin`) hängt an Haus und Gruppen und steht deshalb in
     * keiner Auskunft zu einem Kind. Die Schnittstelle fragt nach, wenn im
     * Text der Nachname eines Kindes des Hauses steht. Dass die Termine
     * trotzdem auf jedem Weg verschwinden, halten eigene Prüfungen fest
     * (`kita-termine.test.ts`, „Termine im Löschkonzept").
     */
    modelle: [],
    behandlung: 'loeschen',
    wann: `${TERMIN.aufbewahrungTage} Tage nach dem letzten Tag des Termins — bei einer Serie nach ihrem letzten Tag. `
      + 'Löscht die Einrichtung einen Termin, ist er sofort weg.',
    begruendung:
      'Ein Termin hat seinen Zweck erfüllt, wenn er vorbei ist. Ein Jahr bleibt er stehen, damit sich im '
      + 'Kita-Jahr noch nachsehen lässt, wann etwas war; eine Pflicht, ihn aufzubewahren, gibt es nicht — '
      + 'die Frist ist gesetzt, nicht aus einem Gesetz hergeleitet.',
  },
  {
    id: 'abstimmungen',
    bezeichnung: 'Antworten auf Abstimmungen',
    beschreibung: 'Was für Ihr Kind auf eine Abstimmung der Einrichtung geantwortet wurde — zum Beispiel, ob es '
      + 'zum Sommerfest kommt —, wann, und ob Sie es waren oder die Einrichtung es für Sie eingetragen hat.',
    /*
     * §348 Die ABSTIMMUNG selbst (`KitaAbstimmung`) hängt an Haus und Gruppen
     * wie ein Termin und steht in keiner Auskunft; die ANTWORT ist ein Datum
     * des Kindes und steht hier. Sie geht auf vier Wegen: mit der Abstimmung
     * (von der Leitung gelöscht oder nach der Frist vom täglichen Lauf), mit
     * dem Kind, und mit dem Träger.
     */
    modelle: ['KindAbstimmungsantwort'],
    behandlung: 'loeschen',
    wann: `${ABSTIMMUNG.aufbewahrungTage} Tage nach dem letzten Tag, an dem geantwortet werden konnte — zusammen mit `
      + 'der Abstimmung. Löscht die Einrichtung die Abstimmung vorher, sind die Antworten sofort weg.',
    begruendung:
      'Eine Antwort hat ihren Zweck erfüllt, wenn der Anlass vorbei ist, nach dem gefragt wurde. Drei Monate '
      + 'bleibt sie stehen, damit die Einrichtung noch nachsehen kann, wer zugesagt hatte; eine Pflicht, sie '
      + 'aufzubewahren, gibt es nicht — die Frist ist gesetzt, nicht aus einem Gesetz hergeleitet.',
  },
  {
    id: 'teilnahmen',
    bezeichnung: 'Teilnahme an Terminen',
    beschreibung: 'Dass Ihr Kind auf der Liste eines Termins der Einrichtung steht — einer AG zum Beispiel oder '
      + 'eines Ausflugs für einen Teil der Kinder — und seit wann.',
    /*
     * §353 Der TERMIN selbst (`KitaTermin`) gehört dem Haus und steht in
     * keiner Auskunft; WER teilnimmt, ist ein Datum des Kindes und steht
     * hier. Die Zeile geht auf fünf Wegen: Die Leitung nimmt das Kind von
     * der Liste; sie macht aus dem Termin einen für alle; der Termin geht
     * (von der Leitung gelöscht oder nach seiner Frist vom täglichen Lauf);
     * die Betreuung endet; der Träger geht.
     */
    modelle: ['KindTerminTeilnahme'],
    behandlung: 'loeschen',
    wann: 'Mit dem Ende der Betreuung — und vorher, sobald die Einrichtung Ihr Kind von der Liste nimmt oder '
      + `den Termin löscht. Spätestens ${TERMIN.aufbewahrungTage} Tage nach dem letzten Tag des Termins, zusammen mit ihm.`,
    begruendung:
      'Die Liste sagt der Gruppe, welches Kind sie wohin schickt, und den Eltern, dass ihr Kind teilnimmt. '
      + 'Nach dem letzten Tag der Betreuung schickt die Gruppe niemanden mehr — der Zweck entfällt am selben '
      + 'Tag, wie beim festen Heimweg. Solange der Termin steht, steht auch seine Liste, damit sich noch '
      + 'nachsehen lässt, wer dabei war; eine Pflicht, sie aufzubewahren, gibt es nicht — die Frist ist die '
      + 'des Termins und gesetzt, nicht aus einem Gesetz hergeleitet.',
  },
  {
    id: 'elternzugang',
    bezeichnung: 'Eltern-Zugänge',
    beschreibung: 'Ihr eigener Zugang zur App: Name, E-Mail-Adresse und das Kennwort '
      + '(nur als Prüfwert, nie lesbar). Auf IHREM Telefon merkt sich die App außerdem die '
      + 'Vornamen Ihrer Kinder und Meldungen, die noch nicht übertragen sind — damit sich '
      + 'auch ohne Netz melden lässt. Beides liegt nur auf Ihrem Gerät: die Vornamen bis '
      + 'zum Abmelden, eine Meldung, bis sie übertragen oder abgewiesen ist.',
    /*
     * KEIN eigenes Modell: Der Zugang ist eine Zeile in der Kontentabelle,
     * die es für die Beschäftigten ohnehin gibt (Rolle `sorgeberechtigt`).
     * Die Wächter, die Modelle zählen, sehen ihn deshalb nicht — dass er
     * trotzdem auf jedem Weg verschwindet, halten eigene Prüfungen fest
     * (`kita-loeschkonzept.test.ts`, „Eltern-Zugänge").
     */
    modelle: [],
    behandlung: 'loeschen',
    wann: 'Sofort, wenn die Einrichtung den Zugang entzieht oder Ihren Kontakt '
      + 'widerruft; sonst zusammen mit den Kontakten, '
      + `${KONTAKT_NACHLAUF_TAGE} Tage nach dem Ende der Betreuung.`,
    begruendung:
      'Der Zugang hat einen einzigen Zweck: die Kinder, an denen Sie als '
      + 'Sorgeberechtigte:r eingetragen sind. Hängt kein Kind mehr daran, gibt '
      + 'es für Name, Adresse und Kennwort keinen Grund mehr. In den '
      + 'Aufzeichnungen bleibt, DASS etwas gemeldet wurde — ohne Ihre Adresse.',
  },
]

/** Alle Modelle des Kinder-Katalogs — für die Vollständigkeitsprüfung. */
export function kinderModelle(): string[] {
  return Array.from(new Set(KINDER_DATENARTEN.flatMap(d => d.modelle))).sort()
}

/** Die eingestellte Frist, nie unter der gesetzlichen Untergrenze. */
export function aufbewahrungJahre(eingestellt: number | null | undefined): number {
  const n = Number.isFinite(eingestellt) ? Math.floor(eingestellt as number) : 0
  return Math.max(MINDEST_AUFBEWAHRUNG_JAHRE, n)
}

/**
 * Der Stichtag: Aufzeichnungen bis einschließlich dieses Tages dürfen die
 * Namenszuordnung verlieren.
 *
 * Eine Aufzeichnung aus dem Jahr J bleibt bis zum Ablauf von J + Frist. Am
 * 07.12.2026 mit fünf Jahren heißt das: alles bis 31.12.2020 — denn 2020er
 * Einträge waren bis Ende 2025 aufzubewahren, und 2021er sind es noch bis
 * Ende 2026.
 */
export function stichtag(heute: string, jahre: number): string {
  const jahr = Number(heute.slice(0, 4))
  return `${jahr - aufbewahrungJahre(jahre) - 1}-12-31`
}

/** Der Tag `tage` vor `heute`, als „YYYY-MM-DD". */
export function tagVor(heute: string, tage: number): string {
  const [j, m, t] = heute.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t) - tage * 86400000).toISOString().slice(0, 10)
}

function minutenZwischen(von: string, bis: string | null): number {
  if (!bis) return 0
  const [a, b] = von.split(':').map(Number)
  const [c, d] = bis.split(':').map(Number)
  return Math.max(0, c * 60 + d - (a * 60 + b))
}

export interface Aufraeumbericht {
  customerId: string
  stichtag: string
  /** Aufenthalte, deren Namenszuordnung entfernt wurde. */
  aufenthalteAnonymisiert: number
  /** Tage × Gruppen, für die eine Belegungszahl geschrieben wurde. */
  belegungstage: number
  /** §326 Notizen im Gruppenbuch aus demselben Zeitraum. */
  notizenGeloescht: number
  /** §327 Frühere Fassungen von Betreuungszeiten, die nur für Tage vor dem Stichtag galten. */
  betreuungsstaendeGeloescht: number
  abmeldungenGeloescht: number
  /** §328 Weitere Angaben in der Akte von Kindern, deren Betreuung geendet hat. */
  aktenwerteGeloescht: number
  /** §351 Feste Heimwege von Kindern, deren Betreuung geendet hat. */
  heimwegeGeloescht: number
  /** §390 Chips von Kindern, deren Betreuung geendet hat. */
  chipsGeloescht: number
  /** §394 Aufzeichnungen über Erste Hilfe, deren fünf Jahre um sind. */
  vorfaelleGeloescht: number
  /** §356 Erklärungen der Eltern — auf allen drei Wegen zusammen (offen am Ende der Betreuung, nie übernommen nach der Protokollfrist, übernommen mit dem Kind). */
  erklaerungenGeloescht: number
  /** §366 Antworten auf Einwilligungen — sie gehen nur mit den Stammdaten des Kindes. */
  einwilligungenGeloescht: number
  gruendeGeloescht: number
  kontakteGeloescht: number
  hinweiseGeloescht: number
  kinderGeloescht: number
  zugriffeGeloescht: number
  bestaetigungenEntkoppelt: number
  /** §309 Meldungen der Eltern, die nie bestätigt wurden. */
  elternmeldungenGeloescht: number
  /** §309 Meldungen „nicht erschienen". */
  meldungenGeloescht: number
  /** §346 Termine, deren letzter Tag länger als die Frist zurückliegt. */
  termineGeloescht: number
  /** §353 Zeilen auf den Listen von Terminen: von Kindern, deren Betreuung geendet hat, und von Terminen, die gehen. */
  teilnahmenGeloescht: number
  /** §348 Abstimmungen, deren letzter Tag länger als die Frist zurückliegt — und die Antworten, die mit ihnen gingen. */
  abstimmungenGeloescht: number
  abstimmungsantwortenGeloescht: number
  /** §309 Eltern-Zugänge, an denen kein Kind mehr hing. */
  elternkontenEntfernt: number
  /** §375 Geräte für Mitteilungen, deren Zugang an keinem Kind mehr hing — oder den es nicht mehr gab. */
  geraeteGeloescht: number
  /** §382 PINs für das Gruppengerät, hinter denen niemand mehr steht, der im Haus arbeitet. */
  pinsGeloescht: number
  /** §382 Ausgeschaltete Gruppengeräte, die keine Zeile des Zugriffsprotokolls mehr nennt. */
  gruppengeraeteGeloescht: number
}

type DB = Prisma.TransactionClient

/**
 * §394 Die Sperre des täglichen Laufs — für alle, die etwas an einem Kind
 * festmachen, das dieser Lauf im selben Augenblick löschen könnte
 * (`vorfallAnlegen`). Derselbe Name wie in `kitaAufraeumen` und
 * `kitaDatenEntfernen`; dass ein Eintrag wirklich auf sie wartet, hält
 * `az-kita-vorfall.mjs` fest.
 */
export const aufraeumenSperren = (db: DB, customerId: string) =>
  db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufraeumen:' + customerId}))`

/**
 * Den Bestand eines Trägers aufräumen. Läuft alles in EINER Transaktion:
 * Entweder steht hinterher die Belegungszahl UND die Namen sind weg, oder
 * beides ist, wie es war. Ein Abbruch dazwischen wäre der schlechteste
 * Zustand — Namen gelöscht und keine Zahl geschrieben.
 */
export async function kitaAufraeumen(
  customerId: string, heute: string,
): Promise<Aufraeumbericht> {
  const einstellung = await prisma.orgSettings.findUnique({
    where: { customerId },
    select: { kitaAufbewahrungJahre: true, kitaProtokollTage: true },
  })
  const grenze = stichtag(heute, einstellung?.kitaAufbewahrungJahre ?? 0)
  const protokollTage = Math.max(1, einstellung?.kitaProtokollTage ?? 90)
  const protokollGrenze = new Date(
    Date.parse(`${heute}T00:00:00Z`) - protokollTage * 86400000)
  const nachlaufGrenze = tagVor(heute, KONTAKT_NACHLAUF_TAGE)
  // Dieselbe Frist als Kalendertag — für alles, was nach Tagen zählt.
  const protokollTag = tagVor(heute, protokollTage)
  // §346 Termine bleiben bis zu diesem Tag (einschließlich) stehen.
  const terminGrenze = tagVor(heute, TERMIN.aufbewahrungTage)
  // §348 Abstimmungen ebenso — mit ihrer eigenen, kürzeren Frist.
  const abstimmungGrenze = tagVor(heute, ABSTIMMUNG.aufbewahrungTage)

  /*
   * §325 ZUERST festschreiben, dann ausdünnen.
   *
   * Der Rückblick auf die Besetzung rechnet aus den Aufenthalten, die weiter
   * unten ihre Namen verlieren. Was bis zum Ende des vorvergangenen Monats
   * noch nicht feststeht, wird deshalb HIER festgeschrieben — in jedem Haus
   * mit einer Besetzungsregel, auch wenn dort nie jemand den Rückblick
   * geöffnet hat. Vor der Transaktion und nicht in ihr: Festgeschriebenes
   * wird nie überschrieben; bricht der Lauf danach ab, ist nichts verloren,
   * und der nächste findet es schon vor.
   */
  await besetzungAllerHaeuserFestschreiben(customerId, heute)

  const bericht = await prisma.$transaction(async (db: DB) => {
    /*
     * Zwei Läufe zur selben Zeit dürfen sich nicht überholen. Beide fänden
     * dieselben alten Aufenthalte, beide schrieben die Belegungszahl — und
     * weil das Schreiben ADDIERT, stünde sie hinterher doppelt da. Die Namen
     * wären dann schon weg; der Fehler ließe sich nie mehr nachrechnen.
     *
     * Die Sperre gilt je Träger und endet mit der Transaktion. Der zweite
     * Lauf wartet, findet danach nichts Altes mehr vor und schreibt nichts.
     */
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufraeumen:' + customerId}))`
    /*
     * §348 Dazu die Sperre der Abstimmungen: Dieser Lauf löscht Abstimmungen
     * und Kinder. Eine Antwort, die in diesem Augenblick gespeichert wird,
     * wartet — und findet danach die Abstimmung oder das Kind nicht mehr vor,
     * statt ohne eines von beiden liegen zu bleiben. Immer in DIESER
     * Reihenfolge genommen (erst Aufräumen, dann Abstimmungen), auch in
     * `kitaDatenEntfernen` — sonst könnten zwei Läufe aufeinander warten.
     */
    await abstimmungenSperren(db, customerId)

    const bericht: Aufraeumbericht = {
      customerId, stichtag: grenze,
      aufenthalteAnonymisiert: 0, belegungstage: 0, notizenGeloescht: 0, betreuungsstaendeGeloescht: 0, abmeldungenGeloescht: 0,
      aktenwerteGeloescht: 0, heimwegeGeloescht: 0, chipsGeloescht: 0, vorfaelleGeloescht: 0, erklaerungenGeloescht: 0, einwilligungenGeloescht: 0, gruendeGeloescht: 0, kontakteGeloescht: 0, hinweiseGeloescht: 0,
      kinderGeloescht: 0, zugriffeGeloescht: 0, bestaetigungenEntkoppelt: 0,
      elternmeldungenGeloescht: 0, meldungenGeloescht: 0, termineGeloescht: 0, teilnahmenGeloescht: 0,
      abstimmungenGeloescht: 0, abstimmungsantwortenGeloescht: 0, elternkontenEntfernt: 0, geraeteGeloescht: 0,
      pinsGeloescht: 0, gruppengeraeteGeloescht: 0,
    }

    /*
     * 0 ── §309 Meldungen der Eltern, die nie jemand bestätigt hat.
     *
     * Sie sind keine Anwesenheit — die Aufsichtspflicht beginnt nicht, wenn
     * jemand zu Hause auf „ist da" tippt. Deshalb zählen sie weder in der
     * Tagesliste noch in der dauerhaften Belegungszahl, und sie werden nicht
     * fünf Jahre aufbewahrt. Sie bleiben die Protokollfrist lang stehen,
     * damit sich klären lässt, was an einem Tag gemeldet war und was nicht,
     * und gehen dann.
     *
     * VOR der Zählung in Schritt 1: Was hier geht, darf dort nicht mehr
     * auftauchen.
     */
    bericht.elternmeldungenGeloescht = (await db.kindAufenthalt.deleteMany({
      where: { customerId, bestaetigtAm: null, datum: { lt: protokollTag } },
    })).count

    // 1 ── Aufenthalte: erst die Zahl schreiben, dann die Zeilen entfernen.
    const alt = await db.kindAufenthalt.findMany({
      // Nur Bestätigtes wird zur Zahl. Nach Schritt 0 gibt es Unbestätigtes
      // dieses Alters gar nicht mehr — die Bedingung steht trotzdem hier:
      // Was gezählt wird, soll an DIESER Zeile stehen und nicht davon
      // abhängen, dass ein anderer Schritt vorher gelaufen ist.
      where: { customerId, datum: { lte: grenze }, bestaetigtAm: { not: null } },
      select: { kindId: true, locationId: true, unitId: true, datum: true,
        kommen: true, gehen: true },
    })
    const jeTag = new Map<string, {
      locationId: string; unitId: string; datum: string
      kinder: Set<string>; minuten: number
    }>()
    for (const a of alt) {
      const k = `${a.unitId}|${a.datum}`
      const e = jeTag.get(k) ?? {
        locationId: a.locationId, unitId: a.unitId, datum: a.datum,
        kinder: new Set<string>(), minuten: 0,
      }
      e.kinder.add(a.kindId)
      e.minuten += minutenZwischen(a.kommen, a.gehen)
      jeTag.set(k, e)
    }
    for (const e of Array.from(jeTag.values())) {
      /*
       * `upsert`, und beim Aktualisieren wird ADDIERT: Läuft das Aufräumen
       * ein zweites Mal über denselben Tag (weil ein Aufenthalt erst nach
       * dem ersten Lauf dazukam), darf die frühere Zahl nicht überschrieben
       * werden. Die Minuten stimmen dann genau. Die Kinderzahl kann um eins
       * zu hoch sein, wenn dasselbe Kind an dem Tag schon gezählt war — das
       * lässt sich ohne Namen nicht mehr unterscheiden, und dass es sich
       * nicht mehr unterscheiden lässt, ist der Sinn der Sache. Über die
       * Schnittstelle entsteht der Fall nicht: Sie trägt Aufenthalte für
       * heute ein — und nachgetragen wird (§326) nur für Tage NACH dem
       * Stichtag (`fruehesterTagVon`).
       */
      await db.kitaTagesbelegung.upsert({
        where: { unitId_datum: { unitId: e.unitId, datum: e.datum } },
        create: {
          customerId, locationId: e.locationId, unitId: e.unitId, datum: e.datum,
          kinder: e.kinder.size, minuten: e.minuten,
        },
        update: {
          kinder: { increment: e.kinder.size }, minuten: { increment: e.minuten },
        },
      })
      bericht.belegungstage++
    }
    bericht.aufenthalteAnonymisiert = (await db.kindAufenthalt.deleteMany({
      where: { customerId, datum: { lte: grenze } },
    })).count

    /*
     * 1b ── §326 Die Notizen im Gruppenbuch desselben Zeitraums.
     *
     * Mit den Aufenthalten, und GANZ: Von einem Aufenthalt bleibt die Zahl,
     * von einer Notiz bliebe ein Satz — und in dem kann trotz der Regel ein
     * Name stehen. Auch die zurückgezogenen Zeilen gehen; an ihnen hängt nur
     * noch, wer wann etwas zurückgezogen hat.
     */
    bericht.notizenGeloescht = (await db.kitaGruppenbuchnotiz.deleteMany({
      where: { customerId, datum: { lte: grenze } },
    })).count

    /*
     * 1c ── §327 Frühere Fassungen von Betreuungszeiten, die nur für Tage bis
     * zum Stichtag galten.
     *
     * Eine frühere Fassung hat einen einzigen Zweck: über vergangene Tage
     * richtig zu rechnen (Gruppenbuch, Abgleich). Für Tage bis zum Stichtag
     * rechnet niemand mehr — ihre Aufenthalte sind eben zu Zahlen geworden.
     */
    bericht.betreuungsstaendeGeloescht = (await db.kindBetreuungsstand.deleteMany({
      where: { customerId, gueltigBis: { lte: grenze } },
    })).count

    // 2 ── Abmeldungen desselben Zeitraums.
    bericht.abmeldungenGeloescht = (await db.kindAbwesenheit.deleteMany({
      where: { customerId, bis: { lte: grenze } },
    })).count

    // 3 ── Bestätigungen: Die Zahl bleibt, die Person dahinter geht.
    bericht.bestaetigungenEntkoppelt = (await db.kitaGruppenbestaetigung.updateMany({
      where: { customerId, datum: { lte: grenze }, bestaetigtVon: { not: '' } },
      data: { bestaetigtVon: '' },
    })).count

    /*
     * 3a ── §394 Aufzeichnungen über Erste Hilfe, deren fünf Jahre um sind.
     *
     * Für ALLE Kinder, nicht nur für die, deren Betreuung geendet hat: Wer
     * von der Krippe bis zum Hort bleibt, ist länger da als die Frist. Und
     * mit einer EIGENEN Grenze — die fünf Jahre stehen in der Vorschrift und
     * folgen nicht der Frist, die der Träger für die Anwesenheit einstellt.
     *
     * Erst die Nachträge, dann die Einträge; beide an ihrem Tag erkannt. Ein
     * Nachtrag, der in dem Augenblick entsteht, in dem sein Eintrag geht,
     * bleibt so nicht für immer liegen: Der nächste Lauf findet ihn.
     *
     * VOR den Stammdaten (5): Hält ein Eintrag als Letztes den Namen eines
     * Kindes fest, geht mit ihm im selben Lauf auch das Kind.
     */
    const vorfallGrenze = vorfallStichtag(heute)
    await db.kindVorfallNachtrag.deleteMany({ where: { customerId, datum: { lte: vorfallGrenze } } })
    bericht.vorfaelleGeloescht = (await db.kindVorfall.deleteMany({
      where: { customerId, datum: { lte: vorfallGrenze } },
    })).count

    // 4 ── Kinder, deren Betreuung geendet hat.
    const beendet = await db.kind.findMany({
      where: { customerId, betreuungBis: { not: null, lt: heute } },
      select: { id: true, betreuungBis: true },
    })
    const beendetIds = beendet.map(k => k.id)
    if (beendetIds.length > 0) {
      bericht.gruendeGeloescht = (await db.kindAbwesenheit.updateMany({
        where: { kindId: { in: beendetIds }, grundVerschluesselt: { not: null } },
        data: { grundVerschluesselt: null },
      })).count
      bericht.hinweiseGeloescht = (await db.kind.updateMany({
        where: { id: { in: beendetIds }, hinweisVerschluesselt: { not: null } },
        data: { hinweisVerschluesselt: null },
      })).count
      // §328 Die weiteren Angaben gehen wie der Hinweis — mit dem Ende der Betreuung, nicht erst mit dem Kind.
      bericht.aktenwerteGeloescht = (await db.kindAktenwert.deleteMany({
        where: { kindId: { in: beendetIds } },
      })).count
      // §351 Der feste Heimweg ebenso: Nach dem letzten Tag schickt die Gruppe niemanden mehr los.
      bericht.heimwegeGeloescht = (await db.kindHeimweg.deleteMany({
        where: { kindId: { in: beendetIds } },
      })).count
      // §390 Der Chip ebenso: Wer nicht mehr betreut wird, meldet sich an keinem Lesegerät mehr an.
      bericht.chipsGeloescht = (await db.kindChip.deleteMany({
        where: { kindId: { in: beendetIds } },
      })).count
      // §356 Worüber bis hierher nicht entschieden wurde, kann nicht mehr übernommen werden — die Schnittstelle
      // lehnt es nach dem Ende der Betreuung ab. NUR die offenen: Die übernommenen sind der Nachweis und bleiben.
      bericht.erklaerungenGeloescht += (await db.kindErklaerung.deleteMany({
        where: { kindId: { in: beendetIds }, status: 'eingereicht' },
      })).count
      // §353 Und die Listen der Termine: Wer nicht mehr betreut wird, nimmt an keiner AG mehr teil.
      bericht.teilnahmenGeloescht = (await db.kindTerminTeilnahme.deleteMany({
        where: { kindId: { in: beendetIds } },
      })).count

      const mitNachlauf = beendet
        .filter(k => (k.betreuungBis ?? '') < nachlaufGrenze).map(k => k.id)
      if (mitNachlauf.length > 0) {
        /*
         * Der Verweis „abgeholt von" geht mit dem Kontakt. Bliebe er stehen,
         * zeigte er auf nichts mehr — in der Auskunft stünde eine Kennung,
         * hinter der niemand ist.
         */
        await db.kindAufenthalt.updateMany({
          where: { kindId: { in: mitNachlauf }, abgeholtVonKontaktId: { not: null } },
          data: { abgeholtVonKontaktId: null },
        })
        bericht.kontakteGeloescht = (await db.kindKontakt.deleteMany({
          where: { kindId: { in: mitNachlauf } },
        })).count
      }

      // 5 ── Stammdaten: erst wenn nichts Namentliches mehr aufzubewahren ist.
      for (const kind of beendet) {
        if ((kind.betreuungBis ?? '') >= nachlaufGrenze) continue
        const rest = await db.kindAufenthalt.count({ where: { kindId: kind.id } })
          + await db.kindAbwesenheit.count({ where: { kindId: kind.id } })
        if (rest > 0) continue
        // §394 Auch eine Aufzeichnung über Erste Hilfe ist etwas Namentliches: Solange eine aufzubewahren ist,
        // bleibt das Kind stehen — sonst stünde im Verbandbuch ein Eintrag über niemanden.
        // §395 Ein ZURÜCKGEZOGENER Eintrag hält das Kind nicht: Er hat keinen Inhalt mehr, zu dem ein Name
        // gehören müsste. Er geht mit dem Kind (die beiden Zeilen darunter) — sonst bliebe er ohne es liegen.
        if (await db.kindVorfall.count({ where: { kindId: kind.id, zurueckgezogenAm: null } }) > 0) continue
        await db.kindVorfallNachtrag.deleteMany({ where: { kindId: kind.id } })
        await db.kindVorfall.deleteMany({ where: { kindId: kind.id } })
        await db.kindGruppe.deleteMany({ where: { kindId: kind.id } })
        await db.kindBetreuungszeit.deleteMany({ where: { kindId: kind.id } })
        await db.kindBetreuungsstand.deleteMany({ where: { kindId: kind.id } })
        await db.kindAktenwert.deleteMany({ where: { kindId: kind.id } })
        await db.kindHeimweg.deleteMany({ where: { kindId: kind.id } })
        await db.kindChip.deleteMany({ where: { kindId: kind.id } })
        // §356 Mit der letzten namentlichen Anwesenheit gibt es nichts mehr, was eine Erklärung belegen müsste.
        bericht.erklaerungenGeloescht += (await db.kindErklaerung.deleteMany({ where: { kindId: kind.id } })).count
        // §366 Die Antworten auf Einwilligungen gehen NUR hier — mit dem Kind, nie vorher (Katalog, „einwilligungen").
        bericht.einwilligungenGeloescht += (await db.kindEinwilligung.deleteMany({ where: { kindId: kind.id } })).count
        await db.kindKontakt.deleteMany({ where: { kindId: kind.id } })
        await db.kitaZugriff.deleteMany({ where: { kindId: kind.id } })
        await db.kindMeldung.deleteMany({ where: { kindId: kind.id } })
        // §348 Was für das Kind auf Abstimmungen geantwortet wurde, geht spätestens mit ihm.
        await db.kindAbstimmungsantwort.deleteMany({ where: { kindId: kind.id } })
        // §353 Auf einer Liste steht es hier schon nicht mehr (oben, mit dem Ende der Betreuung) — die Zeile hier hält es auch dann, wenn dort je etwas liegen bliebe.
        await db.kindTerminTeilnahme.deleteMany({ where: { kindId: kind.id } })
        await db.kind.delete({ where: { id: kind.id } })
        bericht.kinderGeloescht++
      }
    }

    // 6 ── Das Zugriffsprotokoll nach seiner eigenen, kurzen Frist.
    bericht.zugriffeGeloescht = (await db.kitaZugriff.deleteMany({
      where: { customerId, am: { lt: protokollGrenze } },
    })).count

    // 7 ── §309 Die Meldungen „nicht erschienen" nach derselben Frist.
    bericht.meldungenGeloescht = (await db.kindMeldung.deleteMany({
      where: { customerId, datum: { lt: protokollTag } },
    })).count

    /*
     * 7a ── §356 Erklärungen, die nie übernommen wurden, nach derselben Frist
     * — gezählt ab dem Augenblick, seit dem sie nicht mehr offen sind.
     *
     * Die drei Stände stehen hier AUSGESCHRIEBEN und nicht als „alles außer
     * übernommen": Käme ein vierter Stand dazu, fiele er sonst von selbst
     * unter die kurze Frist — und wäre er ein Nachweis, wäre er nach drei
     * Monaten weg, ohne dass es jemand entschieden hätte.
     */
    bericht.erklaerungenGeloescht += (await db.kindErklaerung.deleteMany({
      where: {
        customerId, status: { in: ['abgelehnt', 'zurueckgezogen', 'ersetzt'] },
        erledigtAm: { lt: protokollGrenze },
      },
    })).count

    /*
     * 7b ── §346 Die Termine, deren letzter Tag länger als die Frist her ist.
     *
     * Am LETZTEN Tag gemessen, nicht am ersten: Eine AG, die im September
     * vor zwei Jahren begann und noch läuft, ist kein alter Termin.
     * Dieselbe Grenze wie beim Anlegen (`terminPruefen`) — was die
     * Schnittstelle annimmt, löscht dieser Lauf nicht in derselben Nacht.
     */
    const alteTermine = (await db.kitaTermin.findMany({
      where: { customerId, letzterTag: { lt: terminGrenze } }, select: { id: true },
    })).map(t => t.id)
    if (alteTermine.length > 0) {
      /*
       * §353 Erst die Listen, dann die Termine: An der Zeile hängt das Kind.
       * Bliebe sie liegen, stünde in seiner Auskunft „Termin entfernt" — und
       * kein Lauf fände sie je wieder, solange das Kind betreut wird.
       */
      bericht.teilnahmenGeloescht += (await db.kindTerminTeilnahme.deleteMany({
        where: { customerId, terminId: { in: alteTermine } },
      })).count
      bericht.termineGeloescht = (await db.kitaTermin.deleteMany({
        where: { customerId, id: { in: alteTermine } },
      })).count
    }

    /*
     * 7c ── §348 Die Abstimmungen, deren letzter Tag länger als die Frist her
     * ist — mit ihren Antworten.
     *
     * Erst die Antworten, dann die Abstimmung: An der Antwort hängt das Kind.
     * Gefragt wird nach den Abstimmungen DIESES Trägers; gelöscht wird nach
     * ihren Kennungen. Dieselbe Grenze gilt beim Anlegen nicht — eine
     * Abstimmung entsteht nie mit einem letzten Tag in der Vergangenheit.
     */
    const alteAbstimmungen = (await db.kitaAbstimmung.findMany({
      where: { customerId, bisTag: { lt: abstimmungGrenze } }, select: { id: true },
    })).map(a => a.id)
    if (alteAbstimmungen.length > 0) {
      bericht.abstimmungsantwortenGeloescht = (await db.kindAbstimmungsantwort.deleteMany({
        where: { customerId, abstimmungId: { in: alteAbstimmungen } },
      })).count
      bericht.abstimmungenGeloescht = (await db.kitaAbstimmung.deleteMany({
        where: { customerId, id: { in: alteAbstimmungen } },
      })).count
    }

    /*
     * §375 Geräte für Mitteilungen, deren Konto an keinem Kind (mehr) hängt
     * — oder das es nicht mehr gibt.
     *
     * Im Betrieb gehen sie sofort (`elternkontoAufraeumen`). Dies ist das
     * Netz darunter: Ein Konto kann auch auf Wegen verschwinden, die dieses
     * Modul nicht kennt — über die Benutzerverwaltung, oder weil die Daten
     * einer Beschäftigten gelöscht werden, die zugleich Mutter war.
     */
    const verknuepft = (await db.kindKontakt.findMany({
      where: { customerId, userId: { not: null } }, select: { userId: true }, distinct: ['userId'],
    })).map(k => k.userId!)
    const vorhanden = (await db.user.findMany({
      where: { id: { in: verknuepft } }, select: { id: true },
    })).map(u => u.id)
    bericht.geraeteGeloescht = (await db.kitaElterngeraet.deleteMany({
      where: { customerId, userId: { notIn: vorhanden } },
    })).count

    /*
     * §382 Die Gruppengeräte und die PINs.
     *
     * Beides sind keine Daten der Kinder: Ein Gerät ist ein Zugang, eine PIN
     * das Zugangsmerkmal einer Beschäftigten (sie steht im Katalog der
     * Beschäftigten, `dsgvo-katalog.ts`). Aufgeräumt wird trotzdem hier —
     * dieser Lauf ist der, der jeden Tag für jeden Träger mit Kita-Edition
     * läuft:
     *
     *   • Eine PIN, hinter der niemand Aktives mehr steht, öffnet nichts mehr
     *     (`personAmGeraet`). Sie hat keinen Zweck und geht.
     *   • Ein Gerät, dessen Gruppe es nicht mehr gibt, wird ausgeschaltet.
     *   • Ein ausgeschaltetes Gerät bleibt genau so lange stehen, wie eine
     *     Zeile des Zugriffsprotokolls es nennt. Das Protokoll hat seine
     *     eigene Frist (weiter oben in diesem Lauf); mit seiner letzten
     *     Zeile geht auch das Gerät.
     */
    const mitPin = (await db.kitaPin.findMany({ where: { customerId }, select: { employeeId: true } })).map(p => p.employeeId)
    const aktive = (await db.employee.findMany({
      where: { id: { in: mitPin }, customerId, active: true }, select: { id: true },
    })).map(e => e.id)
    bericht.pinsGeloescht = (await db.kitaPin.deleteMany({
      where: { customerId, employeeId: { notIn: aktive } },
    })).count

    const gruppenDerGeraete = (await db.kitaGeraet.findMany({
      where: { customerId, aktiv: true }, select: { unitId: true }, distinct: ['unitId'],
    })).map(g => g.unitId)
    const gruppenDieEsGibt = (await db.planningUnit.findMany({
      where: { id: { in: gruppenDerGeraete }, type: 'gruppe' }, select: { id: true },
    })).map(g => g.id)
    await db.kitaGeraet.updateMany({
      where: { customerId, aktiv: true, unitId: { notIn: gruppenDieEsGibt } }, data: AUSGESCHALTET,
    })
    const imProtokoll = (await db.kitaZugriff.findMany({
      where: { customerId, geraetId: { not: null } }, select: { geraetId: true }, distinct: ['geraetId'],
    })).map(z => z.geraetId!)
    bericht.gruppengeraeteGeloescht = (await db.kitaGeraet.deleteMany({
      where: { customerId, aktiv: false, id: { notIn: imProtokoll } },
    })).count

    return bericht
  }, { timeout: 60_000 })

  /*
   * 8 ── §309 Eltern-Zugänge, an denen nach alledem kein Kind mehr hängt.
   *
   * NACH der Transaktion, nicht in ihr: Scheitert dieser Schritt, sind die
   * Fristen oben trotzdem eingehalten, und die Konten gehen beim nächsten
   * Lauf — die Frage „welcher Zugang hängt an keinem Kind" ist morgen
   * dieselbe.
   */
  bericht.elternkontenEntfernt = await verwaisteElternkonten(customerId)
  return bericht
}

/** Läufe, die in diesem Prozess gerade unterwegs sind — je Träger einer. */
const unterwegs = new Set<string>()

/**
 * Einmal am Tag aufräumen, angestoßen vom ersten Aufruf der Leitung.
 *
 * WARUM NICHT ZEITGESTEUERT
 * Das Programm hat keinen Zeitgeber, und einen nur hierfür einzuführen hieße,
 * eine zweite Stelle zu schaffen, die ausfallen kann, ohne dass es jemand
 * merkt. Der Lauf hängt stattdessen am Alltag: Öffnet die Leitung ihre
 * Übersicht, wird aufgeräumt, falls es heute noch nicht geschehen ist. Eine
 * Einrichtung, in der niemand mehr die Übersicht öffnet, verarbeitet auch
 * nichts mehr.
 *
 * Der Tag wird erst NACH einem gelungenen Lauf vermerkt. Ein gescheiterter
 * Lauf wird beim nächsten Aufruf wiederholt — und `kitaAufgeraeumtAm` zeigt
 * der Leitung, seit wann nichts mehr durchgelaufen ist.
 */
export async function taeglichAufraeumen(
  customerId: string, heute: string,
): Promise<Aufraeumbericht | null> {
  if (unterwegs.has(customerId)) return null
  const stand = await prisma.orgSettings.findUnique({
    where: { customerId }, select: { kitaAufgeraeumtAm: true },
  })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) return null

  unterwegs.add(customerId)
  try {
    const bericht = await kitaAufraeumen(customerId, heute)
    // `getOrgSettings` legt die Zeile mit den Voreinstellungen an, falls der
    // Träger noch keine hat — ein bloßes `update` liefe sonst ins Leere, und
    // der Lauf gälte morgen wieder als nie geschehen.
    await getOrgSettings(customerId)
    await prisma.orgSettings.update({
      where: { customerId }, data: { kitaAufgeraeumtAm: heute },
    })
    return bericht
  } finally {
    unterwegs.delete(customerId)
  }
}

export type Entfernergebnis =
  | { ok: true }
  | { ok: false; grund: 'unbekannt' | 'hat_aufenthalte' | 'hat_vorfaelle' }

/**
 * Ein Kind restlos entfernen — der Weg für einen Irrtum, nicht für das Ende
 * der Betreuung.
 *
 * Nur möglich, solange es KEINEN Aufenthalt gibt. Sobald ein Kind einen Tag
 * da war, gehört dieser Tag zu den Unterlagen über die Belegung (§47 Abs. 2
 * SGB VIII), und die verschwinden nicht auf Knopfdruck. Dann ist der Weg das
 * Betreuungsende, und die Fristen laufen von selbst.
 *
 * §309 „Aufenthalt" heißt hier: ein BESTÄTIGTER. Eine Meldung der Eltern,
 * die nie jemand bestätigt hat, ist keine Unterlage über die Belegung und
 * hält das Entfernen nicht auf — sie geht mit.
 */
export async function kindRestlosEntfernen(
  kindId: string, customerId: string,
): Promise<Entfernergebnis> {
  const ergebnis = await prisma.$transaction(async (db: DB): Promise<Entfernergebnis> => {
    /*
     * §328 Dieselbe Sperre wie das Schreiben der weiteren Angaben (`aktenfelderSperren`). Ohne sie gäbe es den
     * Augenblick, in dem die Leitung einen Eintrag in die Akte dieses Kindes speichert, während es entfernt
     * wird: Der Eintrag entstünde NACH dem Löschen — und läge dann ohne Kind da, in keiner Akte und in keiner
     * Auskunft. Wer hier wartet, findet das Kind danach entweder noch vor (und löscht seinen Eintrag mit) oder
     * kommt als Erster — dann sieht das Eintragen unter der Sperre nach und findet kein Kind mehr.
     */
    await aktenfelderSperren(db, customerId)
    // §348 Und die der Abstimmungen — aus demselben Grund: Eine Antwort für dieses Kind darf nicht NACH ihm entstehen.
    await abstimmungenSperren(db, customerId)
    const kind = await db.kind.findFirst({
      where: { id: kindId, customerId }, select: { id: true },
    })
    if (!kind) return { ok: false, grund: 'unbekannt' }
    const aufenthalte = await db.kindAufenthalt.count({
      where: { kindId, bestaetigtAm: { not: null } },
    })
    if (aufenthalte > 0) return { ok: false, grund: 'hat_aufenthalte' }
    /*
     * §394 Und solange es KEINE Aufzeichnung über Erste Hilfe gibt. Wem geholfen wurde, der war da — auch wenn
     * an dem Tag niemand „Kommt" gebucht hat —, und die Aufzeichnung ist fünf Jahre aufzubewahren. Unter der
     * Sperre oben gezählt: `vorfallAnlegen` nimmt dieselbe, ein Eintrag kann also nicht dazwischen entstehen.
     *
     * §395 Ein ZURÜCKGEZOGENER Eintrag zählt nicht: Sein Inhalt ist fort, aufzubewahren ist nur noch die Spur
     * — und die hält kein irrtümlich angelegtes Kind fest. Sie geht mit ihm (weiter unten).
     */
    const vorfaelle = await db.kindVorfall.count({ where: { kindId, zurueckgezogenAm: null } })
    if (vorfaelle > 0) return { ok: false, grund: 'hat_vorfaelle' }

    await db.kindAufenthalt.deleteMany({ where: { kindId } })
    await db.kindAbwesenheit.deleteMany({ where: { kindId } })
    await db.kindMeldung.deleteMany({ where: { kindId } })
    await db.kindKontakt.deleteMany({ where: { kindId } })
    await db.kindGruppe.deleteMany({ where: { kindId } })
    await db.kindBetreuungszeit.deleteMany({ where: { kindId } })
    await db.kindBetreuungsstand.deleteMany({ where: { kindId } })
    await db.kindAktenwert.deleteMany({ where: { kindId } })
    await db.kindChip.deleteMany({ where: { kindId } })
    // §394 Einträge gibt es hier keine (siehe oben). Ein Nachtrag kann für einen Tag ohne seinen Eintrag liegen — er geht mit.
    await db.kindVorfallNachtrag.deleteMany({ where: { kindId } })
    // §395 Was hier noch steht, ist zurückgezogen (siehe oben) — Zeilen ohne Inhalt.
    await db.kindVorfall.deleteMany({ where: { kindId } })
    await db.kindHeimweg.deleteMany({ where: { kindId } })
    await db.kindErklaerung.deleteMany({ where: { kindId } })
    await db.kindEinwilligung.deleteMany({ where: { kindId } })
    await db.kindAbstimmungsantwort.deleteMany({ where: { kindId } })
    await db.kindTerminTeilnahme.deleteMany({ where: { kindId } })
    await db.kitaZugriff.deleteMany({ where: { kindId } })
    await db.kind.delete({ where: { id: kindId } })
    return { ok: true }
  })
  // Mit den Kontakten kann ein Eltern-Zugang sein letztes Kind verloren haben.
  if (ergebnis.ok) await verwaisteElternkonten(customerId).catch(() => undefined)
  return ergebnis
}

/**
 * Was über ein Kind gespeichert ist — vollständig und lesbar (Art. 15 DSGVO).
 *
 * Auskunftsberechtigt ist das Kind, vertreten durch die Sorgeberechtigten.
 * Die Schlüssel dieses Objekts sind die Modelle des Katalogs; dass keines
 * fehlt, hält `kita-loeschkonzept.test.ts` fest.
 *
 * WAS JEDE ZEILE ENTHÄLT — UND WAS NICHT
 * Jeder Leser nennt seine Felder ausdrücklich. Die erste Fassung gab die
 * Zeilen aus der Datenbank fast unverändert heraus, und damit die
 * Konto-Kennungen der Fachkräfte (`kommenVon`, `gehenVon`, `gemeldetVon` …).
 * Das war falsch in beide Richtungen: Für Eltern ist eine solche Kennung
 * unlesbar, und sie ist trotzdem ein Datum über einen Dritten. In der
 * Auskunft steht deshalb, WIE etwas erfasst wurde (durch die Einrichtung,
 * durch Eltern, per Chip) — nicht, von wem. Wer es war, klärt im
 * Verdachtsfall der Träger über das Zugriffsprotokoll.
 *
 * Aus demselben Grund stehen Gruppen und Abholende mit NAMEN da und nicht
 * mit Kennung: Eine Auskunft aus Datenbankspalten erfüllt den Buchstaben und
 * verfehlt den Zweck.
 */
async function gruppenNamen(unitIds: string[]): Promise<Map<string, string>> {
  const ids = Array.from(new Set(unitIds))
  if (ids.length === 0) return new Map()
  const einheiten = await prisma.planningUnit.findMany({
    where: { id: { in: ids } }, select: { id: true, name: true },
  })
  return new Map(einheiten.map(e => [e.id, e.name]))
}

export const AUSKUNFT_LESER: Record<string, (kindId: string) => Promise<unknown[]>> = {
  /*
   * §375 Auf wie vielen Geräten die Sorgeberechtigten dieses Kindes
   * Mitteilungen eingeschaltet haben, und seit wann — nicht, WER von ihnen
   * (wie bei den Meldungen „nicht erschienen"), und nicht die Adresse des
   * Geräts: Die ist ein Schlüssel, kein Datum zum Nachlesen.
   */
  KitaElterngeraet: async id => {
    const konten = (await prisma.kindKontakt.findMany({
      where: { kindId: id, userId: { not: null } }, select: { userId: true }, distinct: ['userId'],
    })).map(k => k.userId!)
    if (konten.length === 0) return []
    const geraete = await prisma.kitaElterngeraet.findMany({
      where: { userId: { in: konten } }, select: { createdAt: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    return geraete.map(g => ({ eingeschaltetAm: g.createdAt }))
  },
  Kind: async id => {
    const k = await prisma.kind.findUnique({ where: { id } })
    if (!k) return []
    return [{
      vorname: k.vorname, nachname: k.nachname, geburtsdatum: k.geburtsdatum,
      betreuungVon: k.betreuungVon, betreuungBis: k.betreuungBis,
      hinweis: kitaEntschluesseln(k.hinweisVerschluesselt),
      angelegtAm: k.createdAt,
    }]
  },
  KindGruppe: async id => {
    const zeilen = await prisma.kindGruppe.findMany({
      where: { kindId: id }, orderBy: { von: 'asc' },
    })
    const namen = await gruppenNamen(zeilen.map(z => z.unitId))
    return zeilen.map(z => ({
      gruppe: namen.get(z.unitId) ?? 'Gruppe entfernt', von: z.von, bis: z.bis,
    }))
  },
  KindBetreuungszeit: async id => {
    const zeilen = await prisma.kindBetreuungszeit.findMany({
      where: { kindId: id }, orderBy: { wochentag: 'asc' },
    })
    return zeilen.map(z => ({ wochentag: z.wochentag, von: z.von, bis: z.bis }))
  },
  // §327 Was FRÜHER vereinbart war — in Worten, nicht als Liste von Zahlen.
  KindBetreuungsstand: async id => {
    const zeilen = await prisma.kindBetreuungsstand.findMany({
      where: { kindId: id }, orderBy: { gueltigBis: 'asc' },
    })
    const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
    return zeilen.map(z => {
      const zeiten = zeitenAus(z.zeiten).sort((a, b) => a.wochentag - b.wochentag)
      return {
        gueltigBis: z.gueltigBis,
        betreuungszeiten: zeiten.length > 0
          ? zeiten.map(x => `${TAGE[x.wochentag - 1]} ${x.von}–${x.bis}`).join(', ')
          : 'keine eingetragen',
      }
    })
  },
  // §351 Der feste Heimweg — je Wochentag eine Zeile, der Hinweis im Klartext.
  KindHeimweg: async id => {
    const zeilen = await prisma.kindHeimweg.findMany({ where: { kindId: id }, orderBy: { wochentag: 'asc' } })
    return zeilen.map(z => ({
      wochentag: z.wochentag, um: z.um, art: z.art,
      hinweis: kitaEntschluesseln(z.hinweisVerschluesselt), eingetragenAm: z.createdAt,
    }))
  },
  // §390 Der Chip — dass es einen gibt, seit wann, und worauf seine Nummer endet. Die Nummer selbst kennt auch der Server nicht.
  KindChip: async id => {
    const chip = await prisma.kindChip.findUnique({ where: { kindId: id } })
    return chip ? [{ nummerEndetAuf: chip.endung, ausgegebenAm: chip.ausgegebenAm }] : []
  },
  /*
   * §394 Vorfälle und Erste Hilfe — der Eintrag im Klartext. NICHT darin: wer geholfen und wer es gesehen hat.
   * Das sind Namen Dritter (eine Fachkraft, vielleicht ein anderes Kind), und die Auskunft nennt, WAS geschah,
   * nicht, wer dabei war — dieselbe Regel wie bei den Buchungen. Die Einrichtung nennt sie auf Nachfrage.
   */
  KindVorfall: async id => {
    const zeilen = await prisma.kindVorfall.findMany({
      where: { kindId: id }, orderBy: [{ datum: 'asc' }, { um: 'asc' }, { id: 'asc' }],
    })
    return zeilen.map(z => {
      // §395 Von einem zurückgezogenen Eintrag steht da, DASS es ihn gab und wann er zurückgezogen wurde. Die
      // Begründung nicht: Sie kann das Kind nennen, zu dem er gehörte.
      if (z.zurueckgezogenAm) {
        return { datum: z.datum, um: z.um, eingetragenAm: z.eingetragenAm, zurueckgezogenAm: z.zurueckgezogenAm }
      }
      const i = inhaltLesen(kitaEntschluesseln(z.inhaltVerschluesselt))
      return {
        datum: z.datum, um: z.um, ort: i?.ort ?? null, hergang: i?.hergang ?? null,
        verletzung: i?.verletzung ?? null, ersteHilfe: i?.ersteHilfe ?? null, hilfeUm: i?.hilfeUm ?? null,
        arzt: i ? i.arzt : null, eingetragenAm: z.eingetragenAm, elternInformiertAm: z.elternInformiertAm,
      }
    })
  },
  // §394 Was zu einem Vorfall nachgetragen wurde — mit dem Tag des Vorfalls, damit sich beides zuordnen lässt.
  KindVorfallNachtrag: async id => {
    const zeilen = await prisma.kindVorfallNachtrag.findMany({
      where: { kindId: id }, orderBy: [{ datum: 'asc' }, { verfasstAm: 'asc' }, { id: 'asc' }],
    })
    return zeilen.map(z => ({
      zumVorfallVom: z.datum, nachtrag: kitaEntschluesseln(z.textVerschluesselt), nachgetragenAm: z.verfasstAm,
    }))
  },
  /*
   * §356 Die Erklärungen der Eltern — im Klartext, mit dem Satz, unter dem der Name steht. Der Stand in
   * Worten; das Konto, das erklärt hat, als Name (er steht in der Zeile), nicht als Kennung.
   */
  KindErklaerung: async id => {
    const zeilen = await prisma.kindErklaerung.findMany({
      where: { kindId: id }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    return zeilen.map(z => {
      const woche = wocheAusInhalt(kitaEntschluesseln(z.inhaltVerschluesselt))
      return {
        eingereichtAm: z.createdAt,
        erklaertVon: kitaEntschluesseln(z.nameVerschluesselt),
        unterschrift: z.unterschrift === 'name_kennwort' ? 'Name und Kennwort' : z.unterschrift,
        wortlaut: kitaEntschluesseln(z.wortlautVerschluesselt),
        erklaert: erklaerungInWorten(woche),
        hinweise: (woche ?? []).filter(h => h.hinweis)
          .map(h => `${WOCHENTAG_NAMEN[h.wochentag - 1]}: ${h.hinweis}`).join(' · ') || null,
        sofortEntfallen: z.sofortEntfallen.length > 0
          ? [...z.sofortEntfallen].sort((a, b) => a - b).map(w => WOCHENTAG_NAMEN[w - 1]).join(', ') : null,
        stand: statusInWorten(z.status),
        seit: z.erledigtAm,
        grund: kitaEntschluesseln(z.grundVerschluesselt),
      }
    })
  },
  /*
   * §366 Die Antworten auf Einwilligungen — JEDE, auch die überholte: Das
   * Blatt zeigt, was wann erklärt wurde, nicht nur, was heute gilt. Das
   * Thema steht mit seinem Titel da; der ganze Text, in den eingewilligt
   * wurde, steht im Wortlaut der Antwort (der Server hat ihn hineingeschrieben).
   *
   * „widerrufen" heißt ein Nein nur, wenn vom selben Menschen zum selben
   * Thema zuletzt ein Ja stand — deshalb je Thema gerechnet, nicht über
   * alle Zeilen des Kindes.
   */
  KindEinwilligung: async id => {
    const zeilen = await prisma.kindEinwilligung.findMany({
      where: { kindId: id }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    if (zeilen.length === 0) return []
    const themaIds = Array.from(new Set(zeilen.map(z => z.themaId)))
    const themen = await prisma.kitaEinwilligungsthema.findMany({
      where: { id: { in: themaIds } }, select: { id: true, titel: true, beendetAm: true },
    })
    const widerrufen = new Set(themaIds.flatMap(t => Array.from(widerrufe(zeilen.filter(z => z.themaId === t)))))
    return zeilen.map(z => {
      const thema = themen.find(t => t.id === z.themaId)
      return {
        thema: thema ? thema.titel : 'Thema entfernt',
        antwort: einwilligungInWorten(z.antwort, widerrufen.has(z.id)),
        am: z.createdAt,
        erklaertVon: kitaEntschluesseln(z.nameVerschluesselt),
        unterschrift: z.unterschrift === 'name_kennwort'
          ? 'Name und Kennwort' : 'keine — nicht einwilligen und widerrufen geht ohne',
        wortlaut: kitaEntschluesseln(z.wortlautVerschluesselt),
        gefragtBis: thema?.beendetAm ?? null,
      }
    })
  },
  /*
   * §328 Die weiteren Angaben — unter dem Namen, den der Träger dem Feld gegeben hat, und bei einer besonders
   * geschützten Angabe mit dem, worauf sie beruht.
   */
  KindAktenwert: async id => {
    const werte = await prisma.kindAktenwert.findMany({ where: { kindId: id } })
    if (werte.length === 0) return []
    const felder = await prisma.kitaAktenfeld.findMany({
      where: { id: { in: werte.map(w => w.feldId) } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    })
    return felder.flatMap(feld => {
      const w = werte.find(x => x.feldId === feld.id)
      if (!w) return []
      const wert = kitaEntschluesseln(w.wertVerschluesselt)
      return [{
        angabe: feld.name,
        eintrag: wert === null ? null : wertText(feld.art as Feldart, wert),
        besondersGeschuetzt: feld.besonders,
        grundlage: !feld.besonders ? null
          : feld.grundlage === 'gesetz' ? feld.vorschrift : 'Einwilligung der Sorgeberechtigten',
        einwilligungAm: w.einwilligungAm,
        eingetragenAm: w.updatedAt,
      }]
    })
  },
  KindKontakt: async id => {
    const zeilen = await prisma.kindKontakt.findMany({
      where: { kindId: id }, orderBy: { createdAt: 'asc' },
    })
    return zeilen.map(z => ({
      name: kitaEntschluesseln(z.nameVerschluesselt),
      verhaeltnis: kitaEntschluesseln(z.verhaeltnisVerschluesselt),
      telefon: kitaEntschluesseln(z.telefonVerschluesselt),
      sorgeberechtigt: z.sorgeberechtigt,
      abholberechtigt: z.abholberechtigt,
      notfallkontakt: z.notfallkontakt,
      abholenVon: z.abholenVon, abholenBis: z.abholenBis,
      status: z.status,
      eingetragenAm: z.createdAt, bestaetigtAm: z.bestaetigtAm, widerrufenAm: z.widerrufenAm,
      /*
       * §305 OB dieser Kontakt einen Eltern-Zugang hat — nicht, unter
       * welcher Adresse. Die erste Fassung gab die Adresse mit heraus
       * („beides ist gespeichert, also steht beides hier"). Das war zu kurz
       * gedacht: Die Auskunft über das Kind bekommt, wer sie verlangt — einer
       * der Sorgeberechtigten. Die Adresse des ANDEREN ist dessen eigenes
       * Datum, nicht eines des Kindes, und bei getrennt lebenden Eltern genau
       * das, was der eine vom anderen nicht über die Kita erfahren soll
       * (Art. 15 Abs. 4 DSGVO: Die Auskunft darf die Rechte anderer nicht
       * beeinträchtigen). Die eigene Adresse sieht jeder in seinem Konto.
       */
      elternzugang: z.userId ? 'eingerichtet' : z.einladungHash ? 'eingeladen' : 'keiner',
    }))
  },
  KindAufenthalt: async id => {
    const zeilen = await prisma.kindAufenthalt.findMany({
      where: { kindId: id }, orderBy: [{ datum: 'asc' }, { kommen: 'asc' }],
    })
    const namen = await gruppenNamen(zeilen.map(z => z.unitId))
    const abholer = zeilen.map(z => z.abgeholtVonKontaktId).filter(Boolean) as string[]
    const kontakte = abholer.length ? await prisma.kindKontakt.findMany({
      where: { id: { in: abholer } }, select: { id: true, nameVerschluesselt: true },
    }) : []
    return zeilen.map(z => ({
      datum: z.datum,
      gruppe: namen.get(z.unitId) ?? 'Gruppe entfernt',
      kommen: z.kommen, erfasstDurch: z.kommenQuelle,
      // §306 Von der Einrichtung bestätigt — oder nur von Eltern gemeldet.
      bestaetigt: z.bestaetigtAm !== null, bestaetigtAm: z.bestaetigtAm,
      gehen: z.gehen, gehenErfasstDurch: z.gehenQuelle,
      // §310 Eine Abholung, die Eltern gemeldet haben und die niemand
      // bestätigt hat — nur solange der Aufenthalt offen ist.
      abholungGemeldetUm: z.gehen ? null : z.gehenGemeldet,
      abgeholtVon: z.abgeholtVonKontaktId
        ? kitaEntschluesseln(
          kontakte.find(c => c.id === z.abgeholtVonKontaktId)?.nameVerschluesselt) : null,
    }))
  },
  KindAbwesenheit: async id => {
    const zeilen = await prisma.kindAbwesenheit.findMany({
      where: { kindId: id }, orderBy: { von: 'asc' },
    })
    return zeilen.map(z => ({
      von: z.von, bis: z.bis,
      grund: kitaEntschluesseln(z.grundVerschluesselt),
      gemeldetAm: z.gemeldetAm,
    }))
  },
  /*
   * Das Protokoll gehört in die Auskunft: Wer wann die Daten des Kindes
   * geöffnet hat, ist eine Verarbeitung wie jede andere. Genannt wird die
   * Art und der Zeitpunkt — nicht, WELCHE Fachkraft es war.
   */
  KitaZugriff: id => prisma.kitaZugriff.findMany({
    where: { kindId: id }, select: { art: true, am: true }, orderBy: { am: 'asc' },
  }),
  /*
   * §307 Was geantwortet wurde und wann — nicht, von welchem Konto. Wer die
   * Auskunft liest, ist selbst eine:r der Sorgeberechtigten; welche:r von
   * beiden geantwortet hat, ist ein Datum über den anderen.
   */
  KindMeldung: id => prisma.kindMeldung.findMany({
    where: { kindId: id },
    select: {
      datum: true, art: true, createdAt: true,
      elternBenachrichtigtAm: true, antwort: true, antwortAm: true,
    },
    orderBy: { datum: 'asc' },
  }),
  /*
   * §348 Die Antworten auf Abstimmungen — in Worten: wonach gefragt war und was
   * angekreuzt ist. Wer geantwortet hat, steht nicht da (wie bei der Meldung
   * „nicht erschienen", §307) — nur, ob es Eltern waren oder die Einrichtung.
   */
  /*
   * §353 Auf welchen Listen das Kind steht — mit dem Titel des Termins und
   * seinen Tagen. Wer es eingetragen hat, steht nicht da (wie überall in der
   * Auskunft) — nur, wann.
   */
  KindTerminTeilnahme: async id => {
    const zeilen = await prisma.kindTerminTeilnahme.findMany({
      where: { kindId: id }, orderBy: { createdAt: 'asc' },
    })
    if (zeilen.length === 0) return []
    const termine = await prisma.kitaTermin.findMany({
      where: { id: { in: zeilen.map(z => z.terminId) } },
      select: { id: true, titel: true, datum: true, letzterTag: true, wiederholung: true },
    })
    return zeilen.map(z => {
      const t = termine.find(x => x.id === z.terminId)
      return {
        termin: t?.titel ?? 'Termin entfernt',
        ersterTag: t?.datum ?? null,
        letzterTag: t?.letzterTag ?? null,
        wiederholung: t?.wiederholung ?? null,
        eingetragenAm: z.createdAt,
      }
    })
  },
  KindAbstimmungsantwort: async id => {
    const zeilen = await prisma.kindAbstimmungsantwort.findMany({
      where: { kindId: id }, orderBy: { createdAt: 'asc' },
    })
    if (zeilen.length === 0) return []
    const abstimmungen = await prisma.kitaAbstimmung.findMany({
      where: { id: { in: zeilen.map(z => z.abstimmungId) } }, select: { id: true, titel: true, fragen: true },
    })
    return zeilen.map(z => {
      const a = abstimmungen.find(x => x.id === z.abstimmungId)
      const worte = a ? antwortInWorten(fragenAus(a.fragen), antwortAus(z.antworten)) : []
      return {
        abstimmung: a?.titel ?? 'Abstimmung entfernt',
        antworten: worte.map(w => `${w.frage} — ${w.antworten.join(', ')}`).join(' · ') || '—',
        beantwortetDurch: z.quelle,
        beantwortetAm: z.updatedAt,
      }
    })
  },
}

export async function kinderAuskunft(kindId: string): Promise<Record<string, unknown[]>> {
  const raus: Record<string, unknown[]> = {}
  for (const modell of kinderModelle()) {
    raus[modell] = await AUSKUNFT_LESER[modell](kindId)
  }
  return raus
}

/** Was im Protokoll an der Stelle der Adresse steht, wenn ein Eltern-Zugang entfernt ist. */
export const ZUGANG_ENTFERNT = '(Eltern-Zugang entfernt)'

/**
 * §305 Ein Eltern-Konto entfernen, an dem kein Kind mehr hängt.
 *
 * Ein Zugang mit der Rolle `sorgeberechtigt` hat genau einen Zweck: die
 * Kinder, an denen er eingetragen ist. Wird der letzte Kontakt widerrufen,
 * gelöscht oder der Zugang entzogen, bleibt ein Konto ohne Aufgabe — mit
 * Namen, Adresse und Kennwort eines Menschen, der mit der Einrichtung nichts
 * mehr zu tun hat. Das geht sofort, nicht erst beim nächsten Tageslauf.
 *
 * NUR reine Eltern-Zugänge. Das Konto einer Erzieherin, die zugleich Mutter
 * ist, bleibt selbstverständlich — dort fällt nur die Verknüpfung weg.
 */
export async function elternkontoAufraeumen(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false
  const noch = await prisma.kindKontakt.count({ where: { userId } })
  /*
   * §375 Die Geräte, auf denen dieses Konto Mitteilungen eingeschaltet hat,
   * gehen mit dem letzten Kind — bei JEDEM Konto, also vor der Frage nach
   * der Rolle: Das Konto der Erzieherin, die zugleich Mutter ist, bleibt,
   * aber ihr Telefon hat als „Gerät einer Mutter" keinen Zweck mehr.
   */
  if (noch === 0) await prisma.kitaElterngeraet.deleteMany({ where: { userId } })
  const konto = await prisma.user.findUnique({
    where: { id: userId }, select: { id: true, role: true, email: true },
  })
  if (!konto || konto.role !== 'sorgeberechtigt') return false
  if (noch > 0) return false
  await prisma.passwordResetToken.deleteMany({ where: { email: konto.email } }).catch(() => undefined)
  await prisma.smsTotpCode.deleteMany({ where: { userId } }).catch(() => undefined)
  /*
   * §309 Das Protokoll (`AuditLog`) hält bei jedem Eintrag die Adresse des
   * Handelnden fest. Bliebe sie stehen, läge die E-Mail-Adresse eines
   * Elternteils dort, lange nachdem sein Zugang verschwunden ist — an der
   * einen Stelle, die kein Aufräumen anfasst.
   *
   * Der EINTRAG bleibt: Dass eine sorgeberechtigte Person an einem Tag eine
   * Abholperson eingetragen oder zurückgenommen hat, ist genau der Nachweis,
   * für den es das Protokoll gibt. Die Adresse geht — wie bei den
   * Tagesbestätigungen, bei denen die Zahl bleibt und die Person dahinter
   * nicht.
   */
  await prisma.auditLog.updateMany({ where: { userId }, data: { userEmail: ZUGANG_ENTFERNT } })
  await prisma.user.delete({ where: { id: userId } })
  return true
}

/**
 * §308 Den Eltern-Zugang eines Kontakts lösen — Verknüpfung, Adresse und
 * eine noch offene Einladung — und das Konto entfernen, wenn daran nichts
 * mehr hängt.
 *
 * EINE Funktion für alle Wege, auf denen ein Zugang seine Grundlage
 * verliert: Die Leitung entzieht ihn, widerruft den Kontakt oder nimmt ihm
 * das Sorgerecht. Vorher stand das Lösen nur beim Entziehen; ein
 * widerrufener Kontakt hätte den Zugang zwar sofort verloren (das Tor fragt
 * nach „bestätigt"), aber Verknüpfung, Adresse und Konto wären liegen
 * geblieben — und beim nächsten Bestätigen stillschweigend wieder wirksam
 * geworden. Ein Zugang entsteht durch eine Einladung, nicht durch ein
 * Häkchen an anderer Stelle.
 */
export async function elternzugangLoesen(kontaktId: string): Promise<boolean> {
  const kontakt = await prisma.kindKontakt.findUnique({
    where: { id: kontaktId }, select: { userId: true },
  })
  if (!kontakt) return false
  await prisma.kindKontakt.update({
    where: { id: kontaktId },
    data: {
      userId: null, emailVerschluesselt: null,
      einladungHash: null, einladungBis: null, eingeladenAm: null,
    },
  })
  return elternkontoAufraeumen(kontakt.userId)
}

/**
 * §309 Eltern-Konten eines Trägers entfernen, an denen kein Kind mehr hängt.
 *
 * Der Besen hinter allem, was Kontakte in Mengen löscht: das tägliche
 * Aufräumen (Kontakte gehen dreißig Tage nach Betreuungsende), das restlose
 * Entfernen eines Kindes. Dort wird nicht Kontakt für Kontakt nachgesehen —
 * es wird am Ende einmal gefragt, welche reinen Eltern-Zugänge ohne Kind
 * dastehen.
 *
 * Ein Konto mit der Rolle `sorgeberechtigt` entsteht nur beim Annehmen einer
 * Einladung, in derselben Transaktion wie seine Verknüpfung. „Ohne
 * Verknüpfung" heißt deshalb immer „übrig geblieben" und nie „noch nicht
 * fertig eingerichtet".
 */
export async function verwaisteElternkonten(customerId: string): Promise<number> {
  const konten = await prisma.user.findMany({
    where: { customerId, role: 'sorgeberechtigt' }, select: { id: true },
  })
  let entfernt = 0
  for (const konto of konten) {
    if (await elternkontoAufraeumen(konto.id)) entfernt++
  }
  return entfernt
}

/** Wie viele Kinder ein Träger gespeichert hat — eine Zahl, kein Name. */
export async function kitaBestand(customerId: string): Promise<{ kinder: number }> {
  return { kinder: await prisma.kind.count({ where: { customerId } }) }
}

/**
 * ALLE Kinderdaten eines Trägers entfernen — das Ende der Verarbeitung.
 *
 * WANN DAS GESCHIEHT
 *   • wenn ein Kunde endgültig gelöscht wird, und
 *   • wenn OKUN es auf Weisung des Trägers auslöst, nachdem die Edition
 *     abgeschaltet wurde.
 *
 * WARUM ES DAS BRAUCHT
 * Die Kinder-Tabellen hängen an der Kennung des Kunden, nicht an einer
 * Verknüpfung der Datenbank. Wird der Kunde gelöscht, bleiben sie liegen —
 * Namen von Kindern, die niemand mehr öffnen und niemand mehr aufräumen
 * kann. Dasselbe gilt für eine abgeschaltete Edition: Der tägliche Lauf
 * ruht, die Daten bleiben. Beides wäre genau der Zustand, den das
 * Löschkonzept verhindern soll.
 *
 * WARUM HIER AUCH DIE AUFBEWAHRUNGSPFLICHTIGEN UNTERLAGEN GEHEN
 * Die Pflicht aus §47 Abs. 2 SGB VIII trifft den TRÄGER, nicht uns. Wir
 * verarbeiten in seinem Auftrag, und nach dessen Ende sind die Daten zu
 * löschen oder zurückzugeben (Art. 28 Abs. 3 lit. g DSGVO). Was der Träger
 * aufbewahren muss, nimmt er vorher mit — deshalb löst diesen Weg nie eine
 * Automatik aus, sondern immer ein Mensch, ausdrücklich.
 *
 * Auch die Belegungszahlen gehen: Sie sind nicht personenbezogen, aber sie
 * sind die Daten des Trägers.
 */
export async function kitaDatenEntfernen(customerId: string): Promise<Record<string, number>> {
  return prisma.$transaction(async (db: DB) => {
    // Dieselbe Sperre wie das Aufräumen: Ein Lauf, der gerade Zahlen
    // schreibt, darf nicht in eine Tabelle schreiben, die daneben geleert wird.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufraeumen:' + customerId}))`
    // §348 Dazu die der Abstimmungen, in derselben Reihenfolge wie im täglichen Lauf.
    await abstimmungenSperren(db, customerId)
    const ids = (await db.kind.findMany({
      where: { customerId }, select: { id: true },
    })).map(k => k.id)

    const entfernt: Record<string, number> = {}
    entfernt.KindAufenthalt = (await db.kindAufenthalt.deleteMany({ where: { customerId } })).count
    entfernt.KindAbwesenheit = (await db.kindAbwesenheit.deleteMany({ where: { customerId } })).count
    entfernt.KindKontakt = (await db.kindKontakt.deleteMany({ where: { customerId } })).count
    entfernt.KindMeldung = (await db.kindMeldung.deleteMany({ where: { customerId } })).count
    entfernt.KindGruppe = (await db.kindGruppe.deleteMany({ where: { kindId: { in: ids } } })).count
    entfernt.KindBetreuungszeit = (await db.kindBetreuungszeit.deleteMany({
      where: { kindId: { in: ids } },
    })).count
    // §327 Auch die früheren Fassungen der Betreuungszeiten.
    entfernt.KindBetreuungsstand = (await db.kindBetreuungsstand.deleteMany({
      where: { customerId },
    })).count
    // §328 Die weiteren Angaben der Akte — die Einträge und die Felder selbst.
    entfernt.KindAktenwert = (await db.kindAktenwert.deleteMany({ where: { customerId } })).count
    entfernt.KindHeimweg = (await db.kindHeimweg.deleteMany({ where: { customerId } })).count
    entfernt.KindChip = (await db.kindChip.deleteMany({ where: { customerId } })).count
    // §394 Das Verbandbuch — die Nachträge und die Einträge. Was der Träger davon aufbewahren muss, nimmt er
    // vorher mit (siehe oben).
    entfernt.KindVorfallNachtrag = (await db.kindVorfallNachtrag.deleteMany({ where: { customerId } })).count
    entfernt.KindVorfall = (await db.kindVorfall.deleteMany({ where: { customerId } })).count
    entfernt.KindErklaerung = (await db.kindErklaerung.deleteMany({ where: { customerId } })).count
    // §366 Die Einwilligungen — erst die Antworten (an ihnen hängen die Kinder), dann die Themen der Häuser.
    entfernt.KindEinwilligung = (await db.kindEinwilligung.deleteMany({ where: { customerId } })).count
    entfernt.KitaEinwilligungsthema = (await db.kitaEinwilligungsthema.deleteMany({ where: { customerId } })).count
    entfernt.KitaAktenfeld = (await db.kitaAktenfeld.deleteMany({ where: { customerId } })).count
    entfernt.KitaZugriff = (await db.kitaZugriff.deleteMany({ where: { customerId } })).count
    entfernt.KitaGruppenbestaetigung = (await db.kitaGruppenbestaetigung.deleteMany({
      where: { customerId },
    })).count
    entfernt.KitaTagesbelegung = (await db.kitaTagesbelegung.deleteMany({
      where: { customerId },
    })).count
    // §326 Die Notizen im Gruppenbuch — Freitext der Gruppen.
    entfernt.KitaGruppenbuchnotiz = (await db.kitaGruppenbuchnotiz.deleteMany({
      where: { customerId },
    })).count
    // §346 Die Termine der Häuser — Mitteilungen des Trägers, mit den Konten, die sie angelegt haben.
    // §353 Davor ihre Listen: An denen hängen die Kinder.
    entfernt.KindTerminTeilnahme = (await db.kindTerminTeilnahme.deleteMany({ where: { customerId } })).count
    entfernt.KitaTermin = (await db.kitaTermin.deleteMany({ where: { customerId } })).count
    // §348 Die Abstimmungen — erst die Antworten (an ihnen hängen die Kinder), dann die Fragen.
    entfernt.KindAbstimmungsantwort = (await db.kindAbstimmungsantwort.deleteMany({ where: { customerId } })).count
    entfernt.KitaAbstimmung = (await db.kitaAbstimmung.deleteMany({ where: { customerId } })).count
    // §325 Die festgeschriebenen Zahlen des Rückblicks. Keine Personen — aber
    // Aufzeichnungen des Trägers, wie die Belegung darüber.
    entfernt.KitaBesetzungstag = (await db.kitaBesetzungstag.deleteMany({
      where: { customerId },
    })).count
    // §307 Was die Häuser für sich eingestellt haben — keine Personendaten,
    // aber Daten des Trägers, die ohne die Edition niemand mehr braucht.
    entfernt.KitaStandort = (await db.kitaStandort.deleteMany({ where: { customerId } })).count
    // §311 Die Türschilder. Ihre Kennungen hängen danach noch an den Türen —
    // sie öffnen dann nichts mehr.
    entfernt.KitaTuerschild = (await db.kitaTuerschild.deleteMany({ where: { customerId } })).count
    // §316 Die festgehaltenen Jahresmeldungen. Zahlen, keine Personen — aber
    // Aufzeichnungen des Trägers: Was er aufbewahren muss, nimmt er vorher
    // mit (siehe oben), hier bleibt nichts von ihm zurück.
    entfernt.KitaJahresmeldung = (await db.kitaJahresmeldung.deleteMany({ where: { customerId } })).count
    entfernt.Kind = (await db.kind.deleteMany({ where: { customerId } })).count
    // §375 Die Geräte der Eltern — auch die der Beschäftigten, die zugleich Eltern sind: Ihr Konto bleibt, der Zweck nicht.
    entfernt.KitaElterngeraet = (await db.kitaElterngeraet.deleteMany({ where: { customerId } })).count
    // §382 Die Gruppengeräte und die PINs der Fachkräfte: Ohne die Kinderdaten des Trägers öffnen sie nichts mehr.
    entfernt.KitaGeraet = (await db.kitaGeraet.deleteMany({ where: { customerId } })).count
    entfernt.KitaPin = (await db.kitaPin.deleteMany({ where: { customerId } })).count

    /*
     * §309 Die Eltern-Zugänge des Trägers. Mit den Kontakten oben hängt an
     * keinem von ihnen mehr ein Kind — sie hätten keinen Zweck mehr und
     * blieben doch als anmeldbare Konten stehen. Nur REINE Eltern-Zugänge:
     * Das Konto einer Erzieherin, die zugleich Mutter ist, gehört zum
     * Betrieb und nicht zur Kita-Edition.
     */
    const eltern = await db.user.findMany({
      where: { customerId, role: 'sorgeberechtigt' }, select: { id: true, email: true },
    })
    if (eltern.length > 0) {
      const kontoIds = eltern.map(e => e.id)
      await db.passwordResetToken.deleteMany({ where: { email: { in: eltern.map(e => e.email) } } })
      await db.smsTotpCode.deleteMany({ where: { userId: { in: kontoIds } } })
      await db.auditLog.updateMany({
        where: { userId: { in: kontoIds } }, data: { userEmail: ZUGANG_ENTFERNT },
      })
    }
    entfernt.Elternzugang = (await db.user.deleteMany({
      where: { customerId, role: 'sorgeberechtigt' },
    })).count
    return entfernt
  }, { timeout: 60_000 })
}

/**
 * Welche Modelle das Aufräumen behandelt — für die Vollständigkeitsprüfung.
 * Von Hand gepflegt, neben `kitaAufraeumen`: Ein Modell im Katalog, das hier
 * fehlt, würde nie gelöscht, und die Prüfung macht genau das sichtbar.
 */
export const AUFGERAEUMTE_MODELLE = [
  'Kind', 'KindGruppe', 'KindBetreuungszeit', 'KindBetreuungsstand', 'KindAktenwert', 'KindHeimweg', 'KindChip', 'KindKontakt',
  'KindAufenthalt', 'KindAbwesenheit', 'KitaZugriff', 'KindMeldung', 'KindAbstimmungsantwort', 'KindTerminTeilnahme',
  'KindVorfall', 'KindVorfallNachtrag',
  'KitaElterngeraet',
  'KindEinwilligung',
  'KindErklaerung',
] as const
