/**
 * §305–§308 Was das Programm Eltern, der Leitung und der Gruppe SCHREIBT —
 * alle Texte an einer Stelle, ohne Datenbank, für sich prüfbar.
 *
 * DREI REGELN, DIE HIER NICHT IM ERMESSEN LIEGEN
 *
 *   1. Mit „Sie". Das Programm duzt die Beschäftigten — aber hier spricht die
 *      Einrichtung mit Eltern, und ob eine Kita ihre Eltern duzt, entscheidet
 *      sie, nicht ihre Software. (Die Hinweise an die GRUPPE duzen: Das sind
 *      Beschäftigte.)
 *
 *   2. Kein Name eines Dritten. Wer abholen darf, steht in der Datenbank
 *      verschlüsselt, weil der Name einem Menschen gehört, der nicht einmal
 *      Vertragspartner der Einrichtung ist. Eine E-Mail trüge ihn im Klartext
 *      durch fremde Postfächer. Deshalb nimmt KEINE dieser Funktionen den
 *      Namen einer Abholperson entgegen — was sie nicht bekommt, kann sie
 *      nicht verraten.
 *
 *   3. Was aufs Telefon der Fachkraft geht und was an die Leitung geht,
 *      nennt auch kein KIND: Der Hinweis erscheint auf einem Sperrbildschirm,
 *      die E-Mail der Leitung liegt in einem Postfach, das mehrere lesen.
 *      Diese Funktionen nehmen deshalb gar keinen Namen entgegen.
 *
 * Die Einladung nennt ebenfalls kein Kind: Ihre Adresse tippt ein Mensch
 * ein, und ein Tippfehler schickt sie an einen Fremden.
 *
 *   4. (§354) Eine Nachricht nennt den AUSHANG oder das KIND — nie beides.
 *      Titel, Tag und Ort eines Termins und Titel und Frist einer Abstimmung
 *      liest jede Familie, die es betrifft; das darf in der E-Mail stehen,
 *      und dann steht darin kein Kind. Wird ein Kind auf die Liste eines
 *      Termins gesetzt, steht sein Vorname darin — und dann NICHT, welcher
 *      Termin es ist: Eine AG kann „Sprachförderung" heißen, und Titel und
 *      Kind zusammen sagten einem fremden Postfach, welches Kind gefördert
 *      wird. Die Funktionen sind so geschnitten, dass sie das jeweils andere
 *      gar nicht entgegennehmen. Die BESCHREIBUNG eines Termins steht in
 *      keiner Nachricht: Sie ist lang, und was jemand hineinschreibt, hat
 *      niemand für ein Postfach geschrieben.
 */

import { WIEDERHOLUNG_TEXT, type Wiederholung } from './termine'

export interface Nachricht { titel: string; text: string }

/** Die Einladung zum Eltern-Zugang. Ohne Namen des Kindes. */
export function einladungstext(einrichtung: string, tage: number): Nachricht {
  return {
    titel: `Ihr Zugang bei ${einrichtung}`,
    text: `${einrichtung} hat Sie eingeladen, die Anwesenheit Ihres Kindes selbst zu `
      + 'melden: an- und abmelden, Abwesenheiten eintragen und festlegen, wer '
      + 'abholen darf.\n\n'
      + `Der Verweis gilt ${tage} Tage. Wenn Sie mit dieser Einrichtung nichts zu `
      + 'tun haben, können Sie diese Nachricht einfach löschen — es entsteht '
      + 'dann kein Zugang.',
  }
}

const MEINE_KINDER = 'Wer aktuell abholen darf, sehen Sie nach dem Anmelden unter „Meine Kinder".'

/** An die anderen Sorgeberechtigten: Eine Abholperson wurde eingetragen. */
export function eintragungAnEltern(vorname: string): Nachricht {
  return {
    titel: `Neue Abholperson für ${vorname}`,
    text: `Für ${vorname} wurde eine weitere Abholperson eingetragen. Sie gilt `
      + 'erst, wenn die Einrichtung sie bestätigt hat.\n\n'
      + 'Wer es ist, sehen Sie nach dem Anmelden unter „Meine Kinder". Sind Sie '
      + 'damit nicht einverstanden, können Sie die Eintragung dort mit einem '
      + 'Tipp zurücknehmen.',
  }
}

/** An die Leitung: Eine Eintragung wartet. Ohne jeden Namen. */
export function eintragungAnLeitung(): Nachricht {
  return {
    titel: 'Eine Abholperson wartet auf Bestätigung',
    text: 'Sorgeberechtigte haben für ein Kind eine Abholperson eingetragen. Sie '
      + 'gilt erst, wenn die Einrichtung sie bestätigt hat — bis dahin steht sie '
      + 'in keiner Gruppenliste.',
  }
}

/** An alle Sorgeberechtigten: Die Einrichtung hat bestätigt. */
export function bestaetigungAnEltern(vorname: string): Nachricht {
  return {
    titel: `Die Abholperson für ${vorname} ist bestätigt`,
    text: `Die Einrichtung hat die für ${vorname} eingetragene Abholperson `
      + 'bestätigt. Sie darf im eingetragenen Zeitraum abholen.',
  }
}

/**
 * An die Sorgeberechtigten: Eine Berechtigung gilt nicht (mehr).
 *
 * Vier Lagen, vier Sätze — wer es war und ob sie schon gegolten hat:
 *
 *   Eltern, galt schon          „wurde zurückgenommen, gilt ab sofort nicht mehr"
 *   Eltern, galt noch nicht     „wurde zurückgenommen, war noch nicht bestätigt"
 *   Einrichtung, galt schon     „die Einrichtung hat zurückgenommen"
 *   Einrichtung, galt noch nicht „wurde nicht bestätigt" — das ist die Ablehnung
 */
export function ruecknahmeAnEltern(
  vorname: string, durch: 'eltern' | 'einrichtung', galtSchon: boolean,
): Nachricht {
  const kern: Nachricht = durch === 'eltern'
    ? {
      titel: `Eine Abholberechtigung für ${vorname} wurde zurückgenommen`,
      text: `Für ${vorname} wurde eine Abholberechtigung zurückgenommen. `
        + (galtSchon ? 'Sie gilt ab sofort nicht mehr.' : 'Sie war noch nicht bestätigt.'),
    }
    : galtSchon
      ? {
        titel: `Eine Abholberechtigung für ${vorname} wurde zurückgenommen`,
        text: `Die Einrichtung hat für ${vorname} eine Abholberechtigung `
          + 'zurückgenommen. Sie gilt ab sofort nicht mehr.',
      }
      : {
        titel: `Eine Abholperson für ${vorname} wurde nicht bestätigt`,
        text: `Die Einrichtung hat eine für ${vorname} eingetragene `
          + 'Abholperson nicht bestätigt. Bitte sprechen Sie die Einrichtung an, '
          + 'wenn Sie dazu Fragen haben.',
      }
  return { titel: kern.titel, text: `${kern.text}\n\n${MEINE_KINDER}` }
}

/** An die Leitung: Eltern haben eine BESTÄTIGTE Berechtigung zurückgenommen. */
export function ruecknahmeAnLeitung(): Nachricht {
  return {
    titel: 'Eine Abholberechtigung wurde zurückgenommen',
    text: 'Sorgeberechtigte haben für ein Kind eine bestätigte Abholberechtigung '
      + 'zurückgenommen. Sie gilt ab sofort nicht mehr; die Gruppe im Dienst '
      + 'hat einen Hinweis bekommen.',
  }
}

// ── Aufs Telefon der Fachkräfte — ohne Namen, mit „du" ─────────────────────

/** „Ab sofort nicht mehr" — der dringendste Hinweis des Moduls. */
export function ruecknahmeAnGruppe(): Nachricht {
  return {
    titel: 'Eine Abholberechtigung gilt nicht mehr',
    text: 'In deiner Gruppe wurde eine Abholberechtigung zurückgenommen. '
      + 'Bitte die Liste neu öffnen.',
  }
}

/** Eltern haben ein Kind als angekommen gemeldet. */
export function meldungAnGruppe(): Nachricht {
  return {
    titel: 'Eine Meldung wartet',
    text: 'In deiner Gruppe wurde ein Kind als angekommen gemeldet. Bitte bestätigen.',
  }
}

/** §310 Eltern haben die Abholung eines Kindes gemeldet. */
export function abholungAnGruppe(): Nachricht {
  return {
    titel: 'Eine Abholung wartet',
    text: 'In deiner Gruppe wurde ein Kind als abgeholt gemeldet. Bitte bestätigen.',
  }
}

/** Ein Kind ist weder da noch abgemeldet. */
export function nichtErschienenAnGruppe(): Nachricht {
  return {
    titel: 'Ein Kind ist nicht erschienen',
    text: 'In deiner Gruppe ist ein Kind weder da noch abgemeldet. Ein Blick in die Liste.',
  }
}

// ─── §354 Termine, Abstimmungen, Teilnehmerlisten ───────────────────────────

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']

/**
 * „Freitag, 12.06.2026". Gerechnet wird in Weltzeit, weil der Tag als Text
 * hereinkommt und schon der Tag im Betrieb IST: Mit der Zeitzone des Servers
 * gerechnet, rutschte er um Mitternacht auf den Vortag.
 */
export function tagInWorten(tag: string): string {
  const [j, m, t] = tag.split('-').map(Number)
  const wochentag = WOCHENTAGE[new Date(Date.UTC(j, m - 1, t)).getUTCDay()]
  return `${wochentag}, ${String(t).padStart(2, '0')}.${String(m).padStart(2, '0')}.${j}`
}

/** „Mia", „Mia und Ben", „Mia, Ben und Lina". */
export function aufzaehlung(namen: string[]): string {
  if (namen.length <= 1) return namen[0] ?? ''
  return `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`
}

export interface Terminzeit {
  tag: string
  bisTag: string | null
  von: string | null
  bis: string | null
  wiederholung: string
}

/**
 * Wann ein Termin ist, in einer Zeile. `tag` ist das NÄCHSTE Mal, nicht der
 * erste Tag der Serie: Eine AG, die seit Oktober läuft, begänne sonst in
 * einer Nachricht vom Dezember „ab Oktober".
 */
export function wannInWorten(z: Terminzeit): string {
  const uhr = z.von ? (z.bis ? `${z.von}–${z.bis} Uhr` : `ab ${z.von} Uhr`) : ''
  if (z.wiederholung !== 'keine') {
    const takt = WIEDERHOLUNG_TEXT[z.wiederholung as Wiederholung] ?? ''
    return [`ab ${tagInWorten(z.tag)}`, takt, uhr].filter(Boolean).join(', ')
  }
  const tage = z.bisTag && z.bisTag !== z.tag ? `${tagInWorten(z.tag)} bis ${tagInWorten(z.bisTag)}` : tagInWorten(z.tag)
  return [tage, uhr].filter(Boolean).join(', ')
}

/** An die Eltern: Ein Termin ist neu. Ein Aushang — die Funktion bekommt kein Kind (Regel 4). */
export function neuerTerminAnEltern(
  einrichtung: string, t: { titel: string; wann: string; ort: string | null },
): Nachricht {
  return {
    titel: `Neuer Termin: ${t.titel}`,
    text: `${einrichtung} hat einen Termin eingetragen.\n\n`
      + `${t.titel}\n${t.wann}${t.ort ? `\nOrt: ${t.ort}` : ''}\n\n`
      + 'Für welches Ihrer Kinder er gilt und was sonst dazu gesagt ist, sehen Sie '
      + 'nach dem Anmelden unter „Termine".',
  }
}

/** An die Eltern: Eine Abstimmung ist neu. Ebenfalls ein Aushang, ohne Kind. */
export function neueAbstimmungAnEltern(
  einrichtung: string, a: { titel: string; bisTag: string },
): Nachricht {
  return {
    titel: `Neue Abstimmung: ${a.titel}`,
    text: `${einrichtung} bittet um Ihre Antwort.\n\n`
      + `${a.titel}\nAntworten können Sie bis einschließlich ${tagInWorten(a.bisTag)}.\n\n`
      + 'Die Fragen sehen Sie nach dem Anmelden unter „Abstimmungen" — dort '
      + 'antworten Sie auch.',
  }
}

/**
 * An die Eltern: Ihr Kind steht auf der Liste eines Termins. Mit dem Vornamen
 * — und OHNE den Termin: Die Funktion bekommt weder Titel noch Ort (Regel 4).
 */
export function teilnahmeAnEltern(
  einrichtung: string, vornamen: string[], naechsterTag: string, serie: boolean,
): Nachricht {
  const wer = aufzaehlung(vornamen)
  return {
    titel: `${wer} ${vornamen.length === 1 ? 'ist' : 'sind'} für einen Termin eingetragen`,
    text: `${einrichtung} hat ${wer} für einen Termin eingetragen, an dem nur `
      + `ausgewählte Kinder teilnehmen. Er findet ${serie ? 'das nächste Mal ' : ''}am `
      + `${tagInWorten(naechsterTag)} statt.\n\n`
      + 'Welcher Termin es ist, sehen Sie nach dem Anmelden unter „Termine". '
      + 'Stimmt etwas nicht, sprechen Sie bitte die Einrichtung an.',
  }
}

// ── §356 Die Erklärung zum Heimweg ───────────────────────────────────────────

/*
 *   5. (§356) Eine Nachricht über den Heimweg nennt KEINEN TAG UND KEINE
 *      UHRZEIT. „Mia geht montags um 15:00 allein" sagte einem fremden
 *      Postfach, wann ein Kind ohne Begleitung unterwegs ist. In der
 *      Nachricht steht deshalb nur, DASS etwas erklärt, übernommen oder
 *      abgelehnt wurde — was, steht hinter der Anmeldung. Die Funktionen
 *      nehmen die Woche gar nicht entgegen. Auch der Satz, mit dem die
 *      Einrichtung ablehnt, steht in keiner Nachricht: Ihn hat niemand für
 *      ein Postfach geschrieben.
 */

const BEI_DEN_KINDERN = 'Was erklärt wurde, sehen Sie nach dem Anmelden unter „Meine Kinder".'

/**
 * An die ANDEREN Sorgeberechtigten: Für das Kind wurde der Heimweg neu
 * erklärt. `sofort`: Ein „geht allein" ist damit schon entfallen.
 */
export function erklaerungAnEltern(vorname: string, sofort: boolean): Nachricht {
  return {
    titel: `Der feste Heimweg für ${vorname} wurde neu erklärt`,
    text: `Für ${vorname} wurde der feste Heimweg neu erklärt. Die Erklärung gilt erst, wenn die Einrichtung `
      + 'sie übernommen hat.'
      + (sofort ? ` Ab sofort gilt aber an mindestens einem Tag nicht mehr, dass ${vorname} allein geht.` : '')
      + `\n\n${BEI_DEN_KINDERN}`,
  }
}

/** An die Leitung: Eine Erklärung wartet. Ohne Namen (Regel 3). */
export function erklaerungAnLeitung(sofort: boolean): Nachricht {
  return {
    titel: 'Eine Erklärung zum Heimweg wartet',
    text: 'Sorgeberechtigte haben für ein Kind den festen Heimweg neu erklärt. Die Erklärung wartet darauf, '
      + 'dass Sie sie übernehmen oder ablehnen.'
      + (sofort
        ? ' Ein „geht allein" ist damit schon entfallen — das gilt sofort; die Gruppe im Dienst hat einen '
          + 'Hinweis bekommen.'
        : ''),
  }
}

/** Aufs Telefon der Gruppe im Dienst: Ein „geht allein" gilt nicht mehr. Ohne Namen, mit „du". */
export function heimwegEntfaelltAnGruppe(): Nachricht {
  return {
    titel: 'Ein „geht allein" gilt nicht mehr',
    text: 'In deiner Gruppe haben Eltern zurückgenommen, dass ein Kind allein geht. Bitte die Liste neu öffnen.',
  }
}

/**
 * An alle Sorgeberechtigten: Die Einrichtung hat entschieden.
 *
 * `sofort`: Mit dem Einreichen war schon ein „geht allein" entfallen. Dann
 * stimmt nach einer Ablehnung „es gilt weiter, was bisher galt" nicht — das
 * Entfallene kommt mit der Ablehnung nicht zurück, und genau das müssen die
 * Eltern lesen, sonst rechnen sie am Montag mit einem Kind, das allein kommt.
 */
export function entscheidungAnEltern(
  vorname: string, aktion: 'uebernehmen' | 'ablehnen', sofort: boolean,
): Nachricht {
  return aktion === 'uebernehmen'
    ? {
      titel: `Der feste Heimweg für ${vorname} gilt jetzt`,
      text: `Die Einrichtung hat die Erklärung zum Heimweg für ${vorname} übernommen. Sie gilt ab jetzt so, `
        + `wie sie eingereicht wurde.\n\n${BEI_DEN_KINDERN}`,
    }
    : {
      titel: `Die Erklärung zum Heimweg für ${vorname} wurde nicht übernommen`,
      text: `Die Einrichtung hat die Erklärung zum Heimweg für ${vorname} nicht übernommen. `
        + (sofort
          ? 'Was mit dem Einreichen sofort entfallen ist („geht allein"), bleibt entfallen; im Übrigen gilt weiter, '
            + 'was vorher galt. '
          : 'Es gilt weiter, was bisher galt. ')
        + 'Warum, steht nach dem Anmelden bei der Erklärung unter „Meine Kinder".',
    }
}

/**
 * §375 Die Probe aufs Telefon — die erste Mitteilung, die ein Gerät bekommt.
 *
 * Sie zeigt, wie eine Mitteilung aussieht, und sagt im selben Atemzug, was
 * nie darin stehen wird: was genau los ist. Ein Sperrbildschirm liegt auf dem
 * Schreibtisch und im Bus; der Name eines Kindes gehört dort nicht hin.
 */
export function probeAufsTelefon(): Nachricht {
  return {
    titel: 'Mitteilungen sind eingeschaltet',
    text: 'So meldet sich der Eltern-Zugang auf diesem Gerät. Worum es geht, lesen Sie nach dem Anmelden.',
  }
}

// ─── §378 Hinweise aufs Telefon der Eltern ──────────────────────────────────

/*
 * WAS AUF EINEM SPERRBILDSCHIRM STEHEN DARF
 *
 * Die E-Mail zu einem Ereignis nennt das Kind beim Vornamen — sie liegt in
 * einem Postfach hinter einem Kennwort. Der Hinweis aufs Telefon liegt auf
 * dem Schreibtisch und im Bus. Deshalb nimmt keine dieser Funktionen eine
 * Angabe entgegen: kein Kind, keine Einrichtung, keine Abholperson, kein
 * Termin. Der Hinweis sagt, DASS es etwas gibt und aus welcher Ecke; was es
 * ist, steht hinter der Anmeldung — und in der E-Mail, die weiter hinausgeht.
 *
 * „Nicht erschienen" heißt hier bewusst nicht so: „Ihr Kind ist nicht
 * angekommen" auf einem Sperrbildschirm erschreckt, wen es nichts angeht,
 * und sagt einem Fremden, dass es ein Kind gibt, von dem gerade niemand
 * weiß, wo es ist.
 */

/** Ein Kind ist weder da noch abgemeldet — die Einrichtung fragt nach. */
export function nichtErschienenAufsTelefon(): Nachricht {
  return {
    titel: 'Eine Frage zu heute',
    text: 'Ihre Einrichtung bittet um eine kurze Antwort. Worum es geht, lesen Sie nach dem Anmelden.',
  }
}

/** Eine Abholperson ist eingetragen, bestätigt, abgelehnt oder zurückgenommen. */
export function abholpersonenAufsTelefon(): Nachricht {
  return {
    titel: 'Abholpersonen',
    text: 'Bei den Abholpersonen hat sich etwas geändert. Was, lesen Sie nach dem Anmelden.',
  }
}

/** Der Heimweg ist neu erklärt — oder die Einrichtung hat über eine Erklärung entschieden. */
export function heimwegAufsTelefon(): Nachricht {
  return {
    titel: 'Heimweg',
    text: 'Zum Heimweg gibt es etwas Neues. Was, lesen Sie nach dem Anmelden.',
  }
}

/** Die Einrichtung hat einen Termin eingetragen und den Haken „Eltern benachrichtigen" gesetzt. */
export function terminAufsTelefon(): Nachricht {
  return {
    titel: 'Neuer Termin',
    text: 'Ihre Einrichtung hat einen Termin eingetragen. Welchen, lesen Sie nach dem Anmelden.',
  }
}

/** Ebenso eine Abstimmung. */
export function abstimmungAufsTelefon(): Nachricht {
  return {
    titel: 'Neue Abstimmung',
    text: 'Ihre Einrichtung bittet um Ihre Stimme. Worum es geht, lesen Sie nach dem Anmelden.',
  }
}

/** Ein Kind steht neu auf der Teilnehmerliste eines Termins. */
export function teilnahmeAufsTelefon(): Nachricht {
  return {
    titel: 'Teilnehmerliste',
    text: 'Auf einer Teilnehmerliste steht etwas Neues für Sie. Was, lesen Sie nach dem Anmelden.',
  }
}
