import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { postAnEltern, sammelpostAnEltern, type Brief } from '../kita/elternversand'
import {
  HINWEISE, HINWEIS_HEUTE_SEKUNDEN, HINWEIS_SONST_SEKUNDEN, type Hinweisart,
} from '../kita/elternpush'
import { hinweisAnEltern } from '../kita/elternpushdaten'

/**
 * §378 Der Anschluss der Ereignisse: Zu jedem Anlass, zu dem Eltern eine
 * E-Mail bekommen, geht an GENAU dieselben Konten ein Hinweis aufs Telefon.
 *
 * Geprüft wird der eine Weg (`elternversand.ts`) mit Wegen aus Pappe — und am
 * Quelltext, dass jede der neun Stellen ihn benutzt. An einer Schnittstelle
 * lässt sich das nicht beobachten: Die Zahl der Geräte steht mit Absicht in
 * keiner Antwort, und ohne die Schlüssel des Servers geht nichts hinaus.
 */

const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

// ── Wege aus Pappe ──────────────────────────────────────────────────────────

function wege(opts: {
  mailScheitertAn?: string; angenommen?: number; geraete?: number
  /** `scheitert`: Der Weg gibt ein Versprechen zurück, das scheitert — und merkt sich, ob jemand den Fehler fängt. */
  hinweis?: 'scheitert' | 'haengt' | 'wirft'
} = {}) {
  const mails: { to: string; subject: string; text: string; options?: object }[] = []
  const stapel: { to: string; subject: string; text: string; options?: object }[][] = []
  const hinweise: { userIds: string[]; art: Hinweisart }[] = []
  const stand = { gefangen: false }
  return {
    mails, stapel, hinweise, stand,
    mit: {
      einzeln: async (to: string, subject: string, text: string, options?: object) => {
        if (to === opts.mailScheitertAn) throw new Error('Der Versanddienst antwortet nicht')
        mails.push({ to, subject, text, options })
      },
      gesammelt: async (liste: ({ to: string } & Brief)[]) => {
        stapel.push(liste)
        return opts.angenommen ?? liste.length
      },
      hinweis: (userIds: readonly string[], art: Hinweisart): Promise<number> => {
        hinweise.push({ userIds: [...userIds], art })
        if (opts.hinweis === 'wirft') throw new Error('Der Weg wirft schon beim Aufruf')
        // Ein Push-Dienst, der nie antwortet: Dieses Versprechen wird nie erfüllt.
        if (opts.hinweis === 'haengt') return new Promise<number>(() => undefined)
        if (opts.hinweis === 'scheitert') {
          const fehler = new Error('Der Push-Dienst antwortet nicht')
          return {
            catch: (fangen: (grund: unknown) => unknown) => { stand.gefangen = true; return Promise.resolve(fangen(fehler)) },
          } as unknown as Promise<number>
        }
        return Promise.resolve(opts.geraete ?? 0)
      },
    },
  }
}

const MUTTER = { id: 'konto-mutter', email: 'mutter@pruefung.test' }
const VATER = { id: 'konto-vater', email: 'vater@pruefung.test' }
const brief = (k: { email: string }): Brief => ({
  subject: `Betreff für ${k.email}`, text: `Text für ${k.email}`, options: { ctaUrl: 'https://beispiel.test/eltern', ctaLabel: 'Ansehen' },
})

describe('§378 Der eine Weg an Eltern — jede E-Mail für sich', () => {
  it('jedes Konto bekommt SEINE E-Mail, mit Betreff, Text und Knopf', async () => {
    const w = wege()
    await postAnEltern([MUTTER, VATER], 'abholpersonen', brief, w.mit)
    expect(w.mails).toEqual([
      { to: MUTTER.email, ...brief(MUTTER) },
      { to: VATER.email, ...brief(VATER) },
    ])
  })
  it('der Hinweis geht EINMAL hinaus — an genau die Konten, die eine E-Mail bekommen, und mit dem genannten Anlass', async () => {
    const w = wege()
    await postAnEltern([MUTTER, VATER], 'heimweg', brief, w.mit)
    expect(w.hinweise).toEqual([{ userIds: [MUTTER.id, VATER.id], art: 'heimweg' }])
  })
  it('GEGENPROBE: Mit einem Konto geht der Hinweis an dieses eine — und an kein anderes', async () => {
    const w = wege()
    await postAnEltern([VATER], 'abholpersonen', brief, w.mit)
    expect(w.hinweise).toEqual([{ userIds: [VATER.id], art: 'abholpersonen' }])
    expect(w.mails.map(m => m.to)).toEqual([VATER.email])
  })
  it('ohne Konten geschieht nichts — keine E-Mail und auch kein Hinweis', async () => {
    const w = wege()
    await postAnEltern([], 'abholpersonen', brief, w.mit)
    expect(w.mails).toEqual([])
    expect(w.hinweise).toEqual([])
  })
  // §378 In den vier Tests, die jetzt folgen, stand zuerst `await expect(…).resolves.toBeUndefined()`. Damit prüfte
  // jeder von ihnen nebenbei, WAS zurückkommt — und eine Gegenprobe, die den Weg eine Zahl zurückgeben ließ (J53),
  // fiel am ersten von ihnen auf statt an dem Test, der davon handelt. Ihr Name sagt „nichts wird geworfen" und
  // „hält nichts auf"; dafür genügt, dass der Aufruf zurückkehrt. Was zurückkommt, prüft allein der letzte Test.
  it('scheitert EINE E-Mail, geht die andere hinaus, der Hinweis auch — und nichts wird geworfen', async () => {
    const w = wege({ mailScheitertAn: MUTTER.email })
    await postAnEltern([MUTTER, VATER], 'abholpersonen', brief, w.mit)
    expect(w.mails.map(m => m.to)).toEqual([VATER.email])
    expect(w.hinweise).toEqual([{ userIds: [MUTTER.id, VATER.id], art: 'abholpersonen' }])
  })
  it('scheitert der Hinweis, fängt der Weg den Fehler SELBST — es wartet ja niemand, der ihn fangen könnte', async () => {
    const w = wege({ hinweis: 'scheitert' })
    await postAnEltern([MUTTER, VATER], 'abholpersonen', brief, w.mit)
    expect(w.stand.gefangen).toBe(true)
    expect(w.mails.map(m => m.to)).toEqual([MUTTER.email, VATER.email])
  })
  it('ein Push-Dienst, der NIE antwortet, hält nichts auf: Die Funktion kehrt zurück, sobald die E-Mails übergeben sind', async () => {
    const w = wege({ hinweis: 'haengt' })
    await postAnEltern([MUTTER, VATER], 'nicht_erschienen', brief, w.mit)
    expect(w.hinweise).toHaveLength(1)
    expect(w.mails.map(m => m.to)).toEqual([MUTTER.email, VATER.email])
  })
  it('wirft der Weg des Hinweises schon beim Aufruf, gehen die E-Mails trotzdem hinaus', async () => {
    const w = wege({ hinweis: 'wirft' })
    await postAnEltern([MUTTER, VATER], 'abholpersonen', brief, w.mit)
    expect(w.mails.map(m => m.to)).toEqual([MUTTER.email, VATER.email])
  })
  it('zurück kommt nichts — auch nicht die Zahl der Geräte', async () => {
    const w = wege({ geraete: 7 })
    expect(await postAnEltern([MUTTER], 'abholpersonen', brief, w.mit)).toBeUndefined()
    // Der Hinweis ist hinausgegangen — nur seine Zahl kommt nicht zurück.
    expect(w.hinweise).toHaveLength(1)
  })
})

const E1 = { userId: 'konto-eins', email: 'eins@pruefung.test', kindIds: ['k1'], vornamen: ['Anna'] }
const E2 = { userId: 'konto-zwei', email: 'zwei@pruefung.test', kindIds: ['k2'], vornamen: ['Bodo'] }

describe('§378 Der eine Weg an Eltern — als Stapel', () => {
  it('EIN Stapel mit einer Zeile je Konto — und kein einzelner Versand daneben', async () => {
    const w = wege()
    await sammelpostAnEltern([E1, E2], 'termin', brief, w.mit)
    expect(w.stapel).toEqual([[{ to: E1.email, ...brief(E1) }, { to: E2.email, ...brief(E2) }]])
    expect(w.mails).toEqual([])
  })
  it('der Brief wird je Konto geschrieben — jedes liest von seinen eigenen Kindern', async () => {
    const w = wege()
    await sammelpostAnEltern([E1, E2], 'teilnahme', k => ({ subject: 'Liste', text: k.vornamen.join() }), w.mit)
    expect(w.stapel[0].map(z => z.text)).toEqual(['Anna', 'Bodo'])
  })
  it('der Hinweis geht EINMAL hinaus — an die Konten des Stapels, mit ihrer Kennung und nicht mit ihrer Adresse', async () => {
    const w = wege()
    await sammelpostAnEltern([E1, E2], 'abstimmung', brief, w.mit)
    expect(w.hinweise).toEqual([{ userIds: [E1.userId, E2.userId], art: 'abstimmung' }])
  })
  it('zurück kommt, wie viele E-MAILS der Versanddienst angenommen hat — nicht die Zahl der Geräte', async () => {
    const w = wege({ angenommen: 1, geraete: 7 })
    expect(await sammelpostAnEltern([E1, E2], 'termin', brief, w.mit)).toBe(1)
  })
  it('ohne Konten: null — und weder Stapel noch Hinweis', async () => {
    const w = wege()
    expect(await sammelpostAnEltern([], 'termin', brief, w.mit)).toBe(0)
    expect(w.stapel).toEqual([])
    expect(w.hinweise).toEqual([])
  })
  it('scheitert der Hinweis, fängt der Weg den Fehler selbst — und der Stapel zählt trotzdem', async () => {
    const w = wege({ hinweis: 'scheitert' })
    expect(await sammelpostAnEltern([E1, E2], 'termin', brief, w.mit)).toBe(2)
    expect(w.stand.gefangen).toBe(true)
  })
  it('ein Push-Dienst, der NIE antwortet, hält den Stapel nicht auf', async () => {
    const w = wege({ hinweis: 'haengt' })
    expect(await sammelpostAnEltern([E1, E2], 'termin', brief, w.mit)).toBe(2)
    expect(w.hinweise).toHaveLength(1)
  })
})

// ── Die Anlässe ─────────────────────────────────────────────────────────────

const ARTEN = Object.keys(HINWEISE) as Hinweisart[]

describe('§378 Die Anlässe', () => {
  it('es sind sechs, und jeder hat Titel, Text und ein Ziel im Bereich der Eltern', () => {
    expect([...ARTEN].sort()).toEqual(['abholpersonen', 'abstimmung', 'heimweg', 'nicht_erschienen', 'teilnahme', 'termin'])
    for (const art of ARTEN) {
      const h = HINWEISE[art]
      expect(h.nachricht.titel.length, art).toBeGreaterThan(3)
      expect(h.nachricht.text.length, art).toBeGreaterThan(20)
      expect(h.url, art).toMatch(/^\/eltern(\/[a-z]+)?$/)
    }
  })
  it('sechs verschiedene Titel — am Sperrbildschirm lässt sich lesen, aus welcher Ecke es kommt', () => {
    expect(new Set(ARTEN.map(a => HINWEISE[a].nachricht.titel)).size).toBe(6)
  })
  it('dringend ist NUR die Frage nach einem Kind, das nicht da ist', () => {
    expect(ARTEN.filter(a => HINWEISE[a].dringend)).toEqual(['nicht_erschienen'])
  })
  it('sie hält zwei Stunden — alles andere einen Tag', () => {
    expect(HINWEIS_HEUTE_SEKUNDEN).toBe(7200)
    expect(HINWEIS_SONST_SEKUNDEN).toBe(86400)
    for (const art of ARTEN) {
      expect(HINWEISE[art].ttlSekunden, art).toBe(art === 'nicht_erschienen' ? 7200 : 86400)
    }
  })
  it('das Antippen führt dorthin, wohin auch der Knopf der E-Mail führt', () => {
    expect(ARTEN.map(a => [a, HINWEISE[a].url])).toEqual([
      ['nicht_erschienen', '/eltern'], ['abholpersonen', '/eltern'], ['heimweg', '/eltern'],
      ['termin', '/eltern/termine'], ['abstimmung', '/eltern/abstimmungen'], ['teilnahme', '/eltern/termine'],
    ])
  })
  it('„nicht erschienen" steht NICHT auf dem Sperrbildschirm — dort steht eine Frage, kein Befund', () => {
    const n = HINWEISE.nicht_erschienen.nachricht
    expect(`${n.titel} ${n.text}`).not.toMatch(/erschienen|angekommen|fehlt|Kind/i)
    expect(n.titel).toBe('Eine Frage zu heute')
  })
  it('jeder Hinweis sagt, wo das Übrige steht: nach dem Anmelden', () => {
    for (const art of ARTEN) expect(HINWEISE[art].nachricht.text, art).toMatch(/lesen Sie nach dem Anmelden\.$/)
  })
})

// ── Der Hinweis zu einem Anlass — bis zum Versand ───────────────────────────

const SERVER = { subject: 'mailto:pruefung@example.org', publicKey: 'oeffentlich', privateKey: 'privat' }
const P256DH = 'B' + 'A'.repeat(86)
const AUTH = 'A'.repeat(22)

function bisZumVersand(zeilen: { id: string; userId: string; endpoint: string }[], dienstLehntAb?: string) {
  const gesendet: { endpoint: string; inhalt: string; optionen: Record<string, unknown> }[] = []
  return {
    gesendet,
    mit: {
      schluessel: SERVER,
      lager: {
        finden: async (userIds: string[]) => zeilen.filter(z => userIds.includes(z.userId)).map(z => ({ ...z, p256dh: P256DH, auth: AUTH })),
        entfernen: async () => undefined,
      },
      senden: async (an: { endpoint: string }, inhalt: string, optionen: object) => {
        gesendet.push({ endpoint: an.endpoint, inhalt, optionen: optionen as Record<string, unknown> })
        if (an.endpoint === dienstLehntAb) throw Object.assign(new Error('HTTP 500'), { statusCode: 500 })
        return { statusCode: 201 }
      },
    },
  }
}
const adr = (n: number) => `https://fcm.googleapis.com/fcm/send/pruefung-${n}`
const DREI = [
  { id: 'z1', userId: 'konto-mutter', endpoint: adr(1) },
  { id: 'z2', userId: 'konto-mutter', endpoint: adr(2) },
  { id: 'z3', userId: 'konto-vater', endpoint: adr(3) },
]

describe('§378 Der Hinweis zu einem Anlass', () => {
  for (const art of ARTEN) {
    it(`${art}: Titel, Text und Ziel kommen aus der Tabelle — Haltbarkeit und Dringlichkeit auch`, async () => {
      const v = bisZumVersand(DREI)
      await hinweisAnEltern(['konto-mutter'], art, v.mit)
      const h = HINWEISE[art]
      expect(v.gesendet.map(g => JSON.parse(g.inhalt))).toEqual([
        { title: h.nachricht.titel, body: h.nachricht.text, url: h.url },
        { title: h.nachricht.titel, body: h.nachricht.text, url: h.url },
      ])
      for (const g of v.gesendet) {
        expect(g.optionen.TTL).toBe(h.ttlSekunden)
        expect(g.optionen.urgency).toBe(h.dringend ? 'high' : 'normal')
      }
    })
  }
  it('er geht an die Geräte der GENANNTEN Konten — und an kein anderes', async () => {
    const v = bisZumVersand(DREI)
    await hinweisAnEltern(['konto-vater'], 'termin', v.mit)
    expect(v.gesendet.map(g => g.endpoint)).toEqual([adr(3)])
  })
  it('zurück kommt die Zahl der Geräte dieser Konten — zwei bei der Mutter, eines beim Vater, drei bei beiden', async () => {
    expect(await hinweisAnEltern(['konto-mutter'], 'termin', bisZumVersand(DREI).mit)).toBe(2)
    expect(await hinweisAnEltern(['konto-vater'], 'termin', bisZumVersand(DREI).mit)).toBe(1)
    expect(await hinweisAnEltern(['konto-mutter', 'konto-vater'], 'termin', bisZumVersand(DREI).mit)).toBe(3)
    expect(await hinweisAnEltern(['konto-ohne-geraet'], 'termin', bisZumVersand(DREI).mit)).toBe(0)
  })
  it('… die Zahl der GERÄTE, nicht die der angenommenen Hinweise: Lehnt ein Dienst eines ab, bleiben es drei', async () => {
    const v = bisZumVersand(DREI, adr(2))
    expect(await hinweisAnEltern(['konto-mutter', 'konto-vater'], 'termin', v.mit)).toBe(3)
    // GEGENPROBE: Versucht wurden alle drei — abgelehnt hat der Dienst wirklich eines.
    expect(v.gesendet.map(g => g.endpoint).sort()).toEqual([adr(1), adr(2), adr(3)])
  })
})

// ── Wer den Weg benutzt (Quelltext) ─────────────────────────────────────────

/** Der Text EINER Funktion: von ihrem Kopf bis zum nächsten `export` auf der obersten Ebene. */
function funktion(text: string, name: string): string {
  // Mit „(" oder „<": Die beiden Wege in `elternversand.ts` nehmen ihre Konten als Typangabe.
  const ab = text.search(new RegExp(`export async function ${name}[(<]`))
  expect(ab, name).toBeGreaterThan(0)
  const bis = text.indexOf('\nexport ', ab + 1)
  return bis < 0 ? text.slice(ab) : text.slice(ab, bis)
}

describe('§378 Wer den Weg benutzt (Quelltext)', () => {
  const post = quelle('src/lib/kita/elternpost.ts')
  const STELLEN: [string, string, Hinweisart][] = [
    ['eintragungMelden', 'postAnEltern(eltern', 'abholpersonen'],
    ['bestaetigungMelden', 'postAnEltern(eltern', 'abholpersonen'],
    ['ruecknahmeMelden', 'postAnEltern(eltern', 'abholpersonen'],
    ['erklaerungMelden', 'postAnEltern(eltern', 'heimweg'],
    ['entscheidungMelden', 'postAnEltern(eltern', 'heimweg'],
    ['terminMelden', 'sammelpostAnEltern(empfaenger', 'termin'],
    ['abstimmungMelden', 'sammelpostAnEltern(empfaenger', 'abstimmung'],
    ['teilnahmeMelden', 'sammelpostAnEltern(empfaenger', 'teilnahme'],
  ]
  for (const [name, aufruf, art] of STELLEN) {
    it(`${name}: genau EIN Aufruf des Wegs — mit der Liste, die die Funktion ausgerechnet hat, und dem Anlass „${art}"`, () => {
      const fn = funktion(post, name)
      expect(fn.match(/\b(postAnEltern|sammelpostAnEltern)\(/g) ?? [], name).toHaveLength(1)
      expect(fn, name).toContain(`${aufruf}, '${art}', `)
    })
  }
  it('an Eltern schreibt in dieser Datei nichts mehr am Weg vorbei: Jeder einzelne Versand, der bleibt, geht an die LEITUNG', () => {
    expect(post).not.toMatch(/\bsendEmails\(/)
    const einzelne = post.split(/\bsendEmail\(/).slice(1)
    expect(einzelne.length).toBe(3)
    for (const nach of einzelne) {
      // Die Adresse, der Titel, der Text — und dann der Verweis auf die Seite der Leitung.
      expect(nach.slice(0, 200)).toMatch(/^\s*k\.email, anLeitung\.titel, anLeitung\.text,\s*\{ ctaUrl: `\$\{[a-z.]*basis\}\$\{leitungsseite\(k\.role\)\}`/)
    }
  })
  it('„nicht erschienen": die Nachricht an Eltern geht über den Weg — und kein einzelner Versand steht mehr im Lauf', () => {
    const lauf = quelle('src/lib/kita/nichterschienen-lauf.ts')
    expect(lauf.match(/\b(postAnEltern|sammelpostAnEltern)\(/g) ?? []).toHaveLength(1)
    expect(lauf).toContain("await postAnEltern(konten, 'nicht_erschienen', ")
    expect(lauf).not.toMatch(/\bsendEmails?\(/)
  })
  it('… und nur, wenn die Einrichtung das eingeschaltet hat: Der Aufruf steht HINTER der Frage danach', () => {
    const lauf = quelle('src/lib/kita/nichterschienen-lauf.ts')
    const frage = lauf.indexOf('if (!regel.elternBenachrichtigen) continue')
    expect(frage).toBeGreaterThan(0)
    expect(lauf.indexOf("await postAnEltern(konten, 'nicht_erschienen', ")).toBeGreaterThan(frage)
  })
  it('die Zahl der Geräte verlässt den Weg nicht: Kein Ergebnis in `elternversand.ts` trägt sie', () => {
    const weg = quelle('src/lib/kita/elternversand.ts')
    const einzeln = funktion(weg, 'postAnEltern')
    const stapel = funktion(weg, 'sammelpostAnEltern')
    expect(einzeln).not.toMatch(/\breturn [^\n]*hinweis/)
    expect(einzeln).toMatch(/\): Promise<void> \{/)
    // Der Stapel gibt zurück, was der Stapelversand zurückgibt — und sonst nichts.
    expect(stapel).toMatch(/\n  return gesammelt\(konten\.map\(k => \(\{ to: k\.email, \.\.\.brief\(k\) \}\)\)\)\n\}/)
    expect(stapel.match(/\breturn /g) ?? []).toHaveLength(2)
  })
  it('im Betrieb sind die Wege die echten: der einzelne Versand, der Stapelversand, der Hinweis aus der Tabelle', () => {
    const weg = quelle('src/lib/kita/elternversand.ts')
    expect(funktion(weg, 'postAnEltern')).toContain('mit.einzeln ?? sendEmail\n')
    expect(funktion(weg, 'postAnEltern')).toContain('mit.hinweis ?? hinweisAnEltern\n')
    expect(funktion(weg, 'sammelpostAnEltern')).toContain('mit.gesammelt ?? sendEmails\n')
    expect(funktion(weg, 'sammelpostAnEltern')).toContain('mit.hinweis ?? hinweisAnEltern\n')
  })
})
