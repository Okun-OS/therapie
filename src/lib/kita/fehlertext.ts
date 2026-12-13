/**
 * §318 Was eine Seite der Kita-Edition schreibt, wenn eine Anfrage scheitert.
 *
 * WARUM ES DAS GIBT
 * Überall stand `antwort.error ?? 'Das hat nicht geklappt.'` — der Text des
 * Servers, und wenn keiner kam, ein eigener. Das stimmt, solange der Server
 * antwortet. Ohne Netz antwortet aber nicht der Server, sondern der
 * Dienst im Browser (`public/sw.js`), und der schreibt in dasselbe Feld ein
 * KENNWORT für Programme: `offline`. Die Seiten zeigten es, wie es kam — ein
 * englisches Wort ohne Satz, mitten in einer deutschen Oberfläche, und ohne
 * den Hinweis, dass ein zweiter Versuch gleich helfen kann.
 *
 * Bei den Eltern war das in Stufe 3 aufgefallen und dort behoben (§313). Die
 * Seiten der Leitung und der Fachkraft hatte ich damals nicht durchgesehen.
 *
 * Damit es nicht wieder einreißt, gibt es dazu einen Wächter
 * (`kita-fehlertext.test.ts`): In den Oberflächen der Leitung darf
 * `….error ??` nicht mehr stehen.
 */

/** Der Satz für „keine Verbindung" — auch dort, wo die Anfrage gar nicht erst hinausging. */
export const KEINE_VERBINDUNG = 'Keine Verbindung — bitte gleich noch einmal versuchen.'

/**
 * Der Text zu einer gescheiterten Antwort: der des Servers, sonst `ersatz` —
 * und für das Kennwort `offline` ein Satz.
 */
export function fehlertext(rumpf: unknown, ersatz: string): string {
  const e = rumpf && typeof rumpf === 'object' ? (rumpf as { error?: unknown }).error : undefined
  if (e === 'offline') return KEINE_VERBINDUNG
  return typeof e === 'string' && e.trim() ? e : ersatz
}
