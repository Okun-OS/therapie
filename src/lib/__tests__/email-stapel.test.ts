import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'

/**
 * §354 Der Stapelversand — der Weg, den es nur MIT Schlüssel gibt.
 *
 * Die Prüfungen an der laufenden Anwendung haben keinen Schlüssel für den
 * Versanddienst (und dürften niemandem wirklich schreiben). Was `sendEmails`
 * mit den Antworten des Dienstes tut, lässt sich deshalb nur hier zeigen: Der
 * Dienst ist durch einen Platzhalter ersetzt, der antwortet, was der Test ihm
 * vorgibt. NICHT gezeigt ist damit, dass der echte Dienst so antwortet — die
 * Form der Antwort ist seiner Typbeschreibung entnommen.
 */

const { stapelSenden, einzelnSenden } = vi.hoisted(() => ({ stapelSenden: vi.fn(), einzelnSenden: vi.fn() }))
vi.mock('resend', () => ({
  Resend: class { batch = { send: stapelSenden }; emails = { send: einzelnSenden } },
}))

const SCHLUESSEL_VORHER = process.env.RESEND_API_KEY

async function laden(mitSchluessel: boolean) {
  vi.resetModules()
  if (mitSchluessel) process.env.RESEND_API_KEY = 're_nur_im_test'
  else delete process.env.RESEND_API_KEY
  return import('../email')
}

const post = (n: number, vorne = 'eltern') => Array.from({ length: n }, (_, i) => ({
  to: `${vorne}${i}@example.org`, subject: 'Neuer Termin: Sommerfest', text: 'Text',
  options: { ctaUrl: 'https://example.org/eltern/termine', ctaLabel: 'Termine ansehen' },
}))

beforeEach(() => {
  stapelSenden.mockReset(); einzelnSenden.mockReset()
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterAll(() => {
  if (SCHLUESSEL_VORHER === undefined) delete process.env.RESEND_API_KEY
  else process.env.RESEND_API_KEY = SCHLUESSEL_VORHER
})

describe('§354 In Stapeln', () => {
  it('teilt in Stücke von höchstens hundert — das letzte ist das kürzere, die Reihenfolge bleibt', async () => {
    const { inStapeln, STAPEL_HOECHSTENS } = await laden(false)
    expect(STAPEL_HOECHSTENS).toBe(100)
    expect(inStapeln([], 100)).toEqual([])
    expect(inStapeln([1], 100)).toEqual([[1]])
    const zahlen = Array.from({ length: 250 }, (_, i) => i)
    const stapel = inStapeln(zahlen, 100)
    expect(stapel.map(s => s.length)).toEqual([100, 100, 50])
    expect(stapel.flat()).toEqual(zahlen)
    expect(inStapeln(zahlen.slice(0, 100), 100).map(s => s.length)).toEqual([100])
    expect(inStapeln(zahlen.slice(0, 101), 100).map(s => s.length)).toEqual([100, 1])
  })
})

describe('§354 Ohne Schlüssel (Entwicklung, Prüfungen)', () => {
  it('zählt jede Nachricht als angenommen und ruft den Dienst nicht', async () => {
    const { sendEmails } = await laden(false)
    expect(await sendEmails(post(3))).toBe(3)
    expect(stapelSenden).not.toHaveBeenCalled()
  })
  it('eine Adresse, die noch keine echte ist, wird übersprungen und zählt nicht', async () => {
    const { sendEmails } = await laden(false)
    const liste = [...post(2), { to: 'x@kind.noch-ohne-adresse.invalid', subject: 's', text: 't' }]
    expect(await sendEmails(liste)).toBe(2)
    expect(await sendEmails([])).toBe(0)
  })
})

describe('§354 Mit Schlüssel', () => {
  it('250 Nachrichten gehen in DREI Aufrufen hinaus, nicht in 250', async () => {
    stapelSenden.mockImplementation(async (stapel: unknown[]) => ({ data: { data: stapel.map((_, i) => ({ id: `m${i}` })), errors: [] }, error: null }))
    const { sendEmails } = await laden(true)
    expect(await sendEmails(post(250))).toBe(250)
    expect(stapelSenden).toHaveBeenCalledTimes(3)
    expect(stapelSenden.mock.calls.map(a => (a[0] as unknown[]).length)).toEqual([100, 100, 50])
    expect(einzelnSenden).not.toHaveBeenCalled()
  })
  it('jede Nachricht trägt Adresse, Betreff, Text und die Fassung mit dem Knopf — und jede Adresse steht genau einmal da', async () => {
    stapelSenden.mockImplementation(async (stapel: unknown[]) => ({ data: { data: stapel.map(() => ({ id: 'm' })), errors: [] }, error: null }))
    const { sendEmails } = await laden(true)
    await sendEmails(post(3))
    const [stapel, wahl] = stapelSenden.mock.calls[0] as [{ to: string; subject: string; text: string; html: string; from: string }[], unknown]
    expect(stapel.map(n => n.to)).toEqual(['eltern0@example.org', 'eltern1@example.org', 'eltern2@example.org'])
    expect(stapel.every(n => n.subject === 'Neuer Termin: Sommerfest' && n.text === 'Text' && n.from.length > 0)).toBe(true)
    expect(stapel[0].html).toContain('https://example.org/eltern/termine')
    expect(stapel[0].html).toContain('Termine ansehen')
    // Eine Adresse, die der Dienst ablehnt, hält die anderen nicht auf.
    expect(wahl).toEqual({ batchValidation: 'permissive' })
  })
  it('gezählt wird, was der Dienst ANGENOMMEN hat — nicht, was hineinging', async () => {
    stapelSenden.mockResolvedValue({ data: { data: [{ id: 'a' }, { id: 'b' }], errors: [{ index: 2, message: 'Adresse ungültig' }] }, error: null })
    const { sendEmails } = await laden(true)
    expect(await sendEmails(post(3))).toBe(2)
  })
  it('ein Stapel, den der Dienst ablehnt, zählt null — und die nächsten gehen trotzdem hinaus', async () => {
    stapelSenden
      .mockResolvedValueOnce({ data: null, error: { message: 'zu viele Anfragen' } })
      .mockImplementation(async (stapel: unknown[]) => ({ data: { data: stapel.map(() => ({ id: 'm' })), errors: [] }, error: null }))
    const { sendEmails } = await laden(true)
    expect(await sendEmails(post(150))).toBe(50)
    expect(stapelSenden).toHaveBeenCalledTimes(2)
  })
  it('ein Aufruf, der wirft, wirft nicht weiter: Was gespeichert ist, bleibt gespeichert', async () => {
    stapelSenden.mockRejectedValue(new Error('Netz weg'))
    const { sendEmails } = await laden(true)
    await expect(sendEmails(post(5))).resolves.toBe(0)
  })
  it('im Protokoll einer Ablehnung steht keine Adresse', async () => {
    const fehler = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    stapelSenden.mockResolvedValue({ data: { data: [], errors: [{ index: 0, message: 'ungültig' }] }, error: null })
    const { sendEmails } = await laden(true)
    await sendEmails(post(1, 'geheim'))
    expect(fehler).toHaveBeenCalled()
    expect(fehler.mock.calls.flat().join(' ')).not.toContain('geheim0@example.org')
  })
  it('Adressen, die noch keine echten sind, gehen gar nicht erst an den Dienst', async () => {
    stapelSenden.mockImplementation(async (stapel: unknown[]) => ({ data: { data: stapel.map(() => ({ id: 'm' })), errors: [] }, error: null }))
    const { sendEmails } = await laden(true)
    expect(await sendEmails([...post(1), { to: 'x@kind.noch-ohne-adresse.invalid', subject: 's', text: 't' }])).toBe(1)
    expect((stapelSenden.mock.calls[0][0] as { to: string }[]).map(n => n.to)).toEqual(['eltern0@example.org'])
  })
})
