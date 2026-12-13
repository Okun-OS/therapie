/**
 * §379 Welches Gerät dieser Browser für die Mitteilungen an Eltern
 * eingeschaltet hat — gemerkt, um es beim Abmelden wieder auszuschalten.
 *
 * WARUM
 * Wer sich abmeldet, gibt das Gerät aus der Hand: Die Mutter am Telefon des
 * Vaters, die Erzieherin am Tablet der Gruppe. Bliebe das Gerät beim Server
 * stehen, leuchtete dort weiter auf, was für sie bestimmt ist. Dasselbe gilt
 * seit §139 für die Mitteilungen an Beschäftigte (`pushAbmelden`).
 *
 * WARUM GEMERKT UND NICHT BEIM ABMELDEN AUSGERECHNET
 * Die Kennung ließe sich aus der Anmeldung des Browsers beim
 * Mitteilungsdienst neu rechnen — über den Service Worker, also mit Warten.
 * Das Abmelden wartet aber auf nichts: Die Seite wechselt gleich. Gemerkt
 * ist die Kennung sofort da. Die Seite der Eltern frischt sie bei jedem
 * Laden auf, solange das Gerät beim Server steht.
 *
 * WAS HIER NICHT GESCHIEHT
 * Der Browser wird beim Mitteilungsdienst NICHT abgemeldet. Er hat nur eine
 * Anmeldung, und bei einer Mitarbeiterin mit Kind hängen an ihr auch die
 * Mitteilungen aus dem Dienst. Ausgeschaltet wird beim Server: Was dort
 * nicht steht, bekommt nichts.
 */
const SCHLUESSEL = 'okun_eltern_geraet'

/** Die Kennung dieses Geräts merken — oder vergessen (`null`). */
export function elternGeraetMerken(kennung: string | null): void {
  try {
    if (kennung) window.localStorage.setItem(SCHLUESSEL, kennung)
    else window.localStorage.removeItem(SCHLUESSEL)
  } catch { /* kein Speicher: Dann bleibt beim Abmelden nur der Weg über „Ausschalten". */ }
}

/**
 * Beim Abmelden: dieses Gerät beim Server ausschalten — VOR dem Abmelden,
 * denn danach fehlt die Sitzung, mit der sich das Konto ausweist.
 * Scheitert nie nach außen; eine Abmeldung hängt nicht an einem Gerät.
 */
export async function elternGeraetAbmelden(): Promise<void> {
  if (typeof window === 'undefined') return
  let kennung: string | null = null
  try { kennung = window.localStorage.getItem(SCHLUESSEL) } catch { return }
  if (!kennung) return
  try { window.localStorage.removeItem(SCHLUESSEL) } catch { /* egal */ }
  // `keepalive`: Die Seite wechselt mitten im Aufruf — ohne das bräche er ab.
  await fetch('/api/eltern/push', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kennung }),
    keepalive: true,
  }).catch(() => {})
}
