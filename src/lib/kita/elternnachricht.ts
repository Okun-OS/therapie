/**
 * §354 Wer eine Nachricht bekommt — und was die Leitung danach liest.
 *
 * Ohne Datenbank, ohne Versand: Was hier steht, lässt sich für sich prüfen,
 * und die Masken der Leitung dürfen es einbinden (sie laufen im Browser).
 *
 * WARUM DAS EINE EIGENE DATEI IST
 *
 * Eine E-Mail an das falsche Elternteil ist eine Datenpanne, und sie lässt
 * sich nicht zurückholen. Die Frage „welches Konto bekommt die Nachricht zu
 * welchem Kind" soll deshalb an EINER Stelle entschieden werden, die nichts
 * anderes tut — nicht verstreut in drei Routen zwischen Abfragen und Versand.
 */

export interface Empfaenger {
  userId: string
  email: string
  /** Die EIGENEN Kinder dieses Kontos, die es betrifft — nie die anderer. */
  kindIds: string[]
  vornamen: string[]
}

/**
 * Aus den betroffenen Kindern, den Kontakten mit Zugang und den Konten wird
 * die Liste: je Konto EINE Zeile mit seinen Kindern.
 *
 * Ein Konto, zu dem kein betroffenes Kind gehört, steht nicht darin — auch
 * dann nicht, wenn es in `konten` mitgegeben wurde. Die Funktion verlässt
 * sich also nicht darauf, dass die Abfrage davor schon richtig gefiltert hat.
 *
 * Zwei Elternteile desselben Kindes bekommen je eine Nachricht (zwei Konten,
 * zwei Postfächer); ein Elternteil mit zwei betroffenen Kindern bekommt EINE,
 * in der beide stehen.
 */
export function empfaengerliste(
  kinder: { id: string; vorname: string }[],
  kontakte: { kindId: string; userId: string | null }[],
  konten: { id: string; email: string }[],
): Empfaenger[] {
  const kind = new Map(kinder.map(k => [k.id, k]))
  const liste: Empfaenger[] = []
  for (const konto of konten) {
    const ids = Array.from(new Set(
      kontakte.filter(k => k.userId === konto.id && kind.has(k.kindId)).map(k => k.kindId),
    ))
    if (ids.length === 0) continue
    const eigene = ids.map(id => kind.get(id)!).sort((a, b) => a.vorname.localeCompare(b.vorname, 'de') || a.id.localeCompare(b.id))
    liste.push({
      userId: konto.id, email: konto.email,
      kindIds: eigene.map(k => k.id), vornamen: eigene.map(k => k.vorname),
    })
  }
  return liste.sort((a, b) => a.email.localeCompare(b.email) || a.userId.localeCompare(b.userId))
}

/**
 * So lange steht die Meldung nach dem Speichern, wenn sie etwas zur E-Mail
 * sagt — zwölf Sekunden statt der üblichen vier: Der längste dieser Sätze hat
 * über zwanzig Wörter, und der wichtigste („nicht hinausgegangen") ist der,
 * den niemand erwartet.
 */
export const POST_MELDUNG_MS = 12000

/** Was der Server nach dem Versand zurückgibt. */
export interface Postergebnis {
  /** So viele Konten sollten eine Nachricht bekommen. */
  konten: number
  /** So viele hat der Versanddienst angenommen. Ob sie ankommen, weiß hier niemand. */
  angenommen: number
  /** Das Verschicken selbst ist gescheitert — gespeichert ist trotzdem. */
  gescheitert?: boolean
  /**
   * `nicht_sichtbar`: Die Eltern sehen den Termin zurzeit gar nicht — er liegt
   * weiter voraus, als ihre Seite zeigt, oder jeder Tag bis dahin fällt aus.
   * Dann hat nicht „niemand einen Zugang", und der Satz an die Leitung muss
   * das auseinanderhalten.
   */
  grund?: 'nicht_sichtbar'
}

/**
 * Der Satz, den die Leitung nach dem Speichern liest. Er sagt, was WAR — auch
 * wenn es nicht das ist, was sie wollte: Ein Haken, nach dem niemand etwas
 * bekommt, darf nicht aussehen wie einer, nach dem alle etwas bekommen haben.
 */
export function postInWorten(
  p: Postergebnis | null | undefined, neuAufDerListe?: number,
): { text: string; gut: boolean } {
  if (!p) return { text: '', gut: true }
  if (p.gescheitert) {
    return { text: 'Die E-Mail an die Eltern ist NICHT hinausgegangen — bitte auf anderem Weg Bescheid geben.', gut: false }
  }
  // Bei der Teilnehmerliste: Es kam niemand dazu — dann liegt es nicht an fehlenden Zugängen.
  if (neuAufDerListe === 0) {
    return { text: 'Niemand bekommt eine E-Mail: Es ist kein Kind neu auf die Liste gekommen.', gut: true }
  }
  if (p.grund === 'nicht_sichtbar') {
    return {
      text: 'Niemand bekommt eine E-Mail: Die Eltern sehen diesen Termin zurzeit nicht — er liegt mehr als vier '
        + 'Monate voraus, oder jeder Tag bis dahin fällt aus.',
      gut: true,
    }
  }
  if (p.konten === 0) {
    return {
      text: 'Niemand bekommt eine E-Mail: Unter den Eltern, die es betrifft, hat noch niemand einen Zugang.',
      gut: true,
    }
  }
  if (p.angenommen < p.konten) {
    return {
      text: `Der Versanddienst hat nur ${p.angenommen} von ${p.konten} E-Mails angenommen — bitte auf anderem Weg Bescheid geben.`,
      gut: false,
    }
  }
  return {
    text: p.konten === 1 ? 'Ein Eltern-Konto bekommt eine E-Mail.' : `${p.konten} Eltern-Konten bekommen eine E-Mail.`,
    gut: true,
  }
}

/** Ist das, was aus dem Rumpf einer Antwort kommt, ein Postergebnis? Die Masken trauen dem Server nicht blind. */
export function postAus(roh: unknown): Postergebnis | null {
  if (!roh || typeof roh !== 'object') return null
  const r = roh as Record<string, unknown>
  if (typeof r.konten !== 'number' || typeof r.angenommen !== 'number') return null
  return {
    konten: r.konten, angenommen: r.angenommen,
    ...(r.gescheitert === true ? { gescheitert: true } : {}),
    ...(r.grund === 'nicht_sichtbar' ? { grund: 'nicht_sichtbar' as const } : {}),
  }
}
