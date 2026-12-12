/**
 * §382 Das Gruppengerät — die Regeln. Ohne Datenbank und ohne Server: Diese
 * Datei darf auch von einer Seite geladen werden.
 *
 * WAS EIN GRUPPENGERÄT IST
 * Ein Tablet, das im Gruppenraum bleibt und zu EINER Gruppe gehört. Es meldet
 * sich nicht als Mensch an, sondern als Gerät (Konzept §5.2): Die Leitung
 * legt es an und bekommt einen Code; wer den Code am Tablet eintippt, hat es
 * gekoppelt. Von da an zeigt es im Ruhezustand NICHTS. Erst wenn sich eine
 * Fachkraft mit ihrer PIN ausweist, öffnet es die Liste seiner Gruppe — und
 * was dann bestätigt wird, trägt ihren Namen, nicht den des Geräts.
 *
 * WARUM NICHT EINFACH EIN ANGEMELDETES TABLET
 * Ein Tablet, auf dem eine Fachkraft angemeldet bleibt, hat zwei Fehler. Es
 * gehört einer Person: Wer danach darauf tippt, bestätigt unter ihrem Namen.
 * Und es hängt an ihrem Dienst: Mit dem Ausstempeln ist die Liste zu, auch
 * wenn die Kollegin daneben steht. Das Gerät dreht beides um — die GRUPPE
 * kommt vom Gerät, der NAME von der PIN.
 *
 * WAS DAS GERÄT DARF — UND WAS NICHT
 * Genau die Wege in `GERAETEWEGE`, sonst nichts. Die Liste steht hier und
 * nicht an den einzelnen Schnittstellen, damit sie an EINER Stelle zu lesen
 * ist: Ein Gerät, das im Raum liegt, ist das am leichtesten zu erreichende
 * Stück der ganzen Edition. Was es kann, soll auf eine Bildschirmseite passen.
 */

// ── 1. Woran der Server ein Gerät erkennt ────────────────────────────────

/** Der Keks, mit dem sich ein gekoppeltes Gerät ausweist. */
export const GERAET_KEKS = 'okun_geraet'

/** Wie lange der Keks hält, in Tagen. Jedes Entsperren setzt ihn neu. */
export const GERAET_KEKS_TAGE = 365

/**
 * Der zweite Keks: die Marke des Entsperrens.
 *
 * WARUM ES IHN BRAUCHT
 * „Entsperrt" steht an der Zeile des Geräts. Ohne die Marke wäre damit JEDER
 * Browser offen, der den Keks des Geräts trägt — auch einer, in den jemand
 * diesen Keks kopiert hat. Er müsste keine PIN kennen, nur warten, bis im
 * Gruppenraum jemand entsperrt. Mit der Marke ist offen, wo die PIN
 * eingetippt wurde, und sonst nichts.
 */
export const GERAET_OFFEN_KEKS = 'okun_geraet_offen'

/**
 * Der Kopf, mit dem die Seite des Geräts ihre Aufrufe kennzeichnet.
 *
 * WARUM ES IHN BRAUCHT
 * Auf einem Tablet können ZWEI Kekse liegen: der des Geräts und der eines
 * Menschen, der sich dort irgendwann angemeldet hat. Wer von beiden gemeint
 * ist, darf der Server nicht raten. Die Seite des Geräts sagt es mit diesem
 * Kopf — und dann zählt NUR das Gerät: Eine Anmeldung der Leitung, die
 * daneben liegt, macht aus dem Gruppengerät kein Leitungsgerät.
 *
 * Nebenbei schließt er eine fremde Seite aus: Ein Formular auf einer anderen
 * Adresse kann keinen eigenen Kopf mitschicken.
 */
export const GERAET_KOPF = 'x-kita-geraet'

/** Der Wert des Kopfes bei einem Aufruf, den ein Mensch ausgelöst hat. */
export const GERAET_MENSCH = '1'

/**
 * Der Wert bei einem Aufruf, den NIEMAND ausgelöst hat — die Seite sieht von
 * selbst nach. Er verlängert das Entsperren nicht: Sonst hielte sich ein
 * liegen gelassenes Gerät selbst offen.
 */
export const GERAET_STILL = 'still'

/** Die Kennwörter in den Antworten — die Seite des Geräts entscheidet an ihnen, was sie zeigt. */
export const GERAET_CODES = {
  /** 401 · kein Keks, ein fremder, oder das Gerät ist ausgeschaltet */
  unbekannt: 'GERAET_UNBEKANNT',
  /** 423 · gekoppelt, aber niemand hat entsperrt (oder es ist abgelaufen) */
  gesperrt: 'GERAET_GESPERRT',
  /** 403 · dieser Weg steht nicht in `GERAETEWEGE` */
  wegZu: 'GERAET_WEG_ZU',
  /** 403 · die Gruppe des Geräts gibt es nicht mehr */
  ohneGruppe: 'GERAET_OHNE_GRUPPE',
  /** 403 · der Code zum Koppeln gilt nicht (mehr) */
  codeFalsch: 'CODE_FALSCH',
  /** 429 · von dieser Verbindung kamen zu viele falsche Codes */
  zuVieleVersuche: 'ZU_VIELE_VERSUCHE',
  /** 403 · die PIN stimmt nicht */
  pinFalsch: 'PIN_FALSCH',
  /** 423 · zu viele falsche Versuche — die PIN ruht */
  pinPause: 'PIN_PAUSE',
  /** 410 · zu viele falsche Versuche in Folge — die PIN ist gelöscht */
  pinEntzogen: 'PIN_ENTZOGEN',
} as const

// ── 2. Der Code zum Koppeln ──────────────────────────────────────────────

/** Wie lange ein Code gilt, in Minuten. Er gilt außerdem genau EINMAL. */
export const CODE_MINUTEN = 15

/**
 * 32 Zeichen — ohne die, die sich an einem Tablet verlesen: I und 1, O und 0.
 * Acht davon sind 32⁸, gut eine Billion Möglichkeiten.
 */
export const CODE_ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LAENGE = 8

/**
 * Was jemand eingetippt hat, in die eine Schreibweise bringen — klein oder
 * groß, mit oder ohne Strich und Leerzeichen. `null`, wenn es kein Code sein
 * kann: Dann muss die Datenbank gar nicht erst gefragt werden.
 */
export function codeLesen(eingabe: unknown): string | null {
  if (typeof eingabe !== 'string') return null
  const roh = eingabe.toUpperCase().replace(/[\s-]/g, '')
  if (roh.length !== CODE_LAENGE) return null
  for (let i = 0; i < roh.length; i++) {
    if (CODE_ZEICHEN.indexOf(roh.charAt(i)) < 0) return null
  }
  return roh
}

/** So steht der Code auf dem Bildschirm der Leitung: in zwei Vierergruppen. */
export const codeZeigen = (code: string): string => `${code.slice(0, 4)}-${code.slice(4)}`

// ── 3. Die PIN ───────────────────────────────────────────────────────────

export const PIN_MIN = 4
export const PIN_MAX = 6

export const PIN_TEXT = {
  ziffern: 'Die PIN besteht nur aus Ziffern.',
  laenge: `Die PIN hat ${PIN_MIN} bis ${PIN_MAX} Ziffern.`,
  gleich: 'Lauter gleiche Ziffern sind zu leicht zu erraten. Bitte wähl eine andere PIN.',
  reihe: 'Eine Zahlenreihe wie 1234 ist zu leicht zu erraten. Bitte wähl eine andere PIN.',
} as const

export type Pinpruefung = { ok: true; pin: string } | { ok: false; fehler: string }

/** Eine Reihe auf- oder abwärts: 1234, 6543, 456789. */
function istReihe(pin: string): boolean {
  let auf = true
  let ab = true
  for (let i = 1; i < pin.length; i++) {
    const schritt = pin.charCodeAt(i) - pin.charCodeAt(i - 1)
    if (schritt !== 1) auf = false
    if (schritt !== -1) ab = false
  }
  return auf || ab
}

/**
 * Taugt das als PIN?
 *
 * Abgewiesen wird, was am Tablet jede:r zuerst probiert: lauter gleiche
 * Ziffern und die Reihe. Mehr nicht — eine PIN ist kein Passwort. Was sie
 * schützt, ist nicht ihre Länge, sondern dass falsche Versuche GEZÄHLT werden
 * (`nachFehlversuch`) und dass sie nur an einem gekoppelten Gerät etwas öffnet.
 */
export function pinPruefen(eingabe: unknown): Pinpruefung {
  if (typeof eingabe !== 'string' || !/^[0-9]+$/.test(eingabe)) return { ok: false, fehler: PIN_TEXT.ziffern }
  if (eingabe.length < PIN_MIN || eingabe.length > PIN_MAX) return { ok: false, fehler: PIN_TEXT.laenge }
  if (/^([0-9])\1+$/.test(eingabe)) return { ok: false, fehler: PIN_TEXT.gleich }
  if (istReihe(eingabe)) return { ok: false, fehler: PIN_TEXT.reihe }
  return { ok: true, pin: eingabe }
}

/** So viele falsche Versuche, dann ruht die PIN. */
export const PIN_VERSUCHE = 5
/** So lange ruht sie, in Minuten. */
export const PIN_PAUSE_MINUTEN = 15
/** So viele falsche Versuche IN FOLGE, dann ist sie gelöscht — die Person legt im Profil eine neue fest. */
export const PIN_ENTZUG_AB = 15

export type NachFehlversuch =
  | { art: 'falsch'; fehlversuche: number; uebrig: number }
  | { art: 'pause'; fehlversuche: number; bis: Date }
  | { art: 'entzogen' }

/**
 * Was nach einem falschen Versuch gilt.
 *
 * Gezählt wird an der PIN der Person, nicht am Gerät: Wer von Tablet zu
 * Tablet geht, fängt nicht neu an. Eine richtige PIN setzt die Zahl auf null.
 *
 * Die Rechnung dahinter: Eine vierstellige PIN hat 10 000 Möglichkeiten, von
 * denen `pinPruefen` 24 ausschließt (zehnmal lauter gleiche Ziffern, sieben
 * Reihen aufwärts, sieben abwärts). Bis zum Löschen sind es 15 Versuche,
 * verteilt auf mindestens eine halbe Stunde — eine Trefferchance von etwa
 * 1 zu 665, und danach gibt es nichts mehr zu raten.
 */
export function nachFehlversuch(bisher: number, jetzt: Date): NachFehlversuch {
  const zahl = Math.max(0, Math.floor(bisher)) + 1
  if (zahl >= PIN_ENTZUG_AB) return { art: 'entzogen' }
  if (zahl % PIN_VERSUCHE === 0) {
    return { art: 'pause', fehlversuche: zahl, bis: new Date(jetzt.getTime() + PIN_PAUSE_MINUTEN * 60_000) }
  }
  return { art: 'falsch', fehlversuche: zahl, uebrig: PIN_VERSUCHE - (zahl % PIN_VERSUCHE) }
}

/**
 * Ruht die PIN gerade? Dann wird sie gar nicht erst geprüft — auch die
 * richtige nicht. Sonst verriete die Antwort während der Pause, ob ein
 * Versuch gestimmt hätte.
 */
export function pinPause(gesperrtBis: Date | null | undefined, jetzt: Date): Date | null {
  return gesperrtBis && gesperrtBis.getTime() > jetzt.getTime() ? gesperrtBis : null
}

// ── 4. Entsperrt — und wie lange ─────────────────────────────────────────

/** So lange bleibt das Gerät offen, nachdem zuletzt jemand darauf getippt hat. */
export const ENTSPERRT_MINUTEN = 5

export const entsperrtBis = (jetzt: Date): Date => new Date(jetzt.getTime() + ENTSPERRT_MINUTEN * 60_000)

export function geraetEntsperrt(
  g: { entsperrtVon: string | null; entsperrtBis: Date | null }, jetzt: Date,
): boolean {
  return !!g.entsperrtVon && !!g.entsperrtBis && g.entsperrtBis.getTime() > jetzt.getTime()
}

// ── 5. Die Wege, die ein entsperrtes Gerät gehen darf ────────────────────

export interface Geraeteweg {
  methode: 'GET' | 'POST' | 'DELETE'
  /** Die Adresse, wie sie im Ordner `src/app` steht — `[id]` steht für eine Kennung. */
  pfad: string
  wozu: string
  /**
   * §359 Dieser Weg verlängert das Entsperren NIE — auch dann nicht, wenn die
   * Anfrage sich nicht als still ausgibt. Für Wege, die die Seite von selbst
   * und immer wieder geht: Verlängerten sie, hielte ein Tablet, auf dem die
   * Liste nur daliegt, sich selbst offen, ganz ohne dass jemand tippt.
   */
  still?: true
}

/**
 * ALLES, was am Gruppengerät geht. Es sind genau die Wege, die die
 * Gruppenliste der Fachkraft braucht (`components/kita/Gruppenliste.tsx`) —
 * ohne die Korrektur eines Eintrags, die der Leitung vorbehalten ist — und
 * seit §383 das Lebenszeichen der Seite (der letzte Eintrag).
 *
 * Was hier NICHT steht, beantwortet `requireKita` einem Gerät mit 403: die
 * Akte, die Übersicht, das Gruppenbuch, die Kontakte zum Bearbeiten, jede
 * Einstellung. Auch dann, wenn die Person, die entsperrt hat, es an ihrem
 * eigenen Telefon dürfte.
 */
export const GERAETEWEGE: readonly Geraeteweg[] = [
  { methode: 'GET', pfad: '/api/kita/gruppe', wozu: 'die Liste der Gruppe öffnen' },
  { methode: 'POST', pfad: '/api/kita/gruppe/bestaetigen', wozu: 'bestätigen, wer da ist' },
  { methode: 'GET', pfad: '/api/kita/gruppe/einwilligungen', wozu: 'nachsehen, wozu eingewilligt ist' },
  { methode: 'POST', pfad: '/api/kita/aufenthalt', wozu: 'ein Kind als gekommen oder gegangen eintragen' },
  { methode: 'POST', pfad: '/api/kita/abwesenheit', wozu: 'ein Kind abwesend melden' },
  { methode: 'DELETE', pfad: '/api/kita/abwesenheit/[id]', wozu: 'eine Abwesenheit zurücknehmen' },
  { methode: 'GET', pfad: '/api/kita/kinder/[id]/kontakte', wozu: 'nachsehen, wer abholen darf' },
  /*
   * §383 Der achte Eintrag ist kein Weg zu einem Kind. Die Seite des Tablets
   * meldet damit, dass noch jemand darauf tippt — auch, wer nur liest oder
   * blättert, soll nicht nach fünf Minuten vor einem gesperrten Bildschirm
   * stehen. Er geht durch dieselbe Tür wie die sieben darüber (`requireKita`):
   * Verlängert wird dort, an EINER Stelle, und nur für ein Gerät, das in
   * diesem Augenblick offen ist. Die Schnittstelle dahinter tut selbst nichts.
   */
  { methode: 'POST', pfad: '/api/kita/gruppe/lebenszeichen', wozu: 'melden, dass noch jemand am Gerät ist' },
  /*
   * §359 Der neunte ist das Gegenstück zum achten: Die offene Liste fragt
   * damit alle halbe Minute, ob sich etwas geändert hat. Auch er führt zu
   * keinem Kind — zurück kommt ein Siegel, sonst nichts. Und er ist STILL:
   * Das Lebenszeichen ist dazu da, zu verlängern, weil jemand tippt; die
   * Abfrage darf es nie, weil niemand tippt.
   */
  { methode: 'GET', pfad: '/api/kita/gruppe/stand', wozu: 'nachsehen, ob sich an der Liste etwas geändert hat', still: true },
  /*
   * §395 Vier für das Verbandbuch. Ein Unfall geschieht im Gruppenraum, und
   * dort hängt das Tablet: Wer geholfen hat, hält es an Ort und Stelle fest,
   * sieht, was heute schon festgehalten ist, trägt nach — und zieht den
   * Eintrag zurück, den sie eben beim falschen Kind geschrieben hat. Wie
   * überall am Gerät gilt die Gruppe des Geräts, nicht der Dienstplan; und
   * alle Einträge EINES Kindes (die Sicht der Leitung) gibt es hier nicht —
   * das beantwortet die Schnittstelle selbst mit 403.
   */
  { methode: 'GET', pfad: '/api/kita/vorfaelle', wozu: 'nachsehen, was heute im Verbandbuch der Gruppe steht' },
  { methode: 'POST', pfad: '/api/kita/vorfaelle', wozu: 'festhalten, dass Erste Hilfe geleistet wurde' },
  { methode: 'POST', pfad: '/api/kita/vorfaelle/[id]', wozu: 'einen Eintrag im Verbandbuch ergänzen' },
  { methode: 'POST', pfad: '/api/kita/vorfaelle/[id]/zurueckziehen', wozu: 'einen eben geschriebenen Eintrag zurückziehen' },
]

/** Der Eintrag zu diesem Aufruf — verglichen wird Stück für Stück, nie „beginnt mit". */
function geraeteweg(methode: string, pfad: string): Geraeteweg | undefined {
  const teile = pfad.replace(/\/+$/, '').split('/')
  const m = methode.toUpperCase()
  return GERAETEWEGE.find(weg => {
    if (weg.methode !== m) return false
    const muster = weg.pfad.split('/')
    if (muster.length !== teile.length) return false
    return muster.every((stueck, i) => (stueck === '[id]' ? teile[i].length > 0 : stueck === teile[i]))
  })
}

/** Steht dieser Aufruf in der Liste? */
export function geraetewegOffen(methode: string, pfad: string): boolean {
  return geraeteweg(methode, pfad) !== undefined
}

/** §359 Ist das ein Weg, der nie verlängert (`still`)? Für alles, was nicht in der Liste steht: nein — das ist ohnehin zu. */
export function geraetewegStill(methode: string, pfad: string): boolean {
  return geraeteweg(methode, pfad)?.still === true
}

// ── 6. Was auf dem gesperrten Bildschirm steht ───────────────────────────

/**
 * Der Name einer Fachkraft auf dem gesperrten Bildschirm: Vorname und der
 * erste Buchstabe des Nachnamens. Das Gerät liegt in einem Raum, durch den
 * auch Eltern gehen — der volle Name der Kollegin gehört dort nicht hin.
 */
export function sperrname(name: string): string {
  const teile = name.trim().split(/\s+/).filter(Boolean)
  if (teile.length < 2) return teile[0] ?? ''
  return `${teile[0]} ${teile[teile.length - 1].charAt(0).toUpperCase()}.`
}

/**
 * Die Namen für den gesperrten Bildschirm. Wo zwei Kolleginnen gleich
 * abgekürzt würden („Anna B." und „Anna B."), steht für beide der volle Name:
 * Wer die falsche antippt, sammelt mit der eigenen PIN Fehlversuche bei der
 * anderen.
 */
export function sperrnamen<T extends { name: string }>(leute: T[]): (T & { anzeige: string })[] {
  const zahl: Record<string, number> = {}
  for (const p of leute) {
    const kurz = sperrname(p.name)
    zahl[kurz] = (zahl[kurz] ?? 0) + 1
  }
  return leute.map(p => {
    const kurz = sperrname(p.name)
    return { ...p, anzeige: zahl[kurz] > 1 ? p.name.trim() : kurz }
  })
}

/** Die Bezeichnung eines Geräts („Tablet Igelgruppe") — höchstens so lang. */
export const BEZEICHNUNG_MAX = 60

/** So viele eingeschaltete Geräte kann ein Haus haben. */
export const GERAETE_JE_HAUS = 30
