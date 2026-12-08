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
 */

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
