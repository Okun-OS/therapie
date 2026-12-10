import { describe, it, expect } from 'vitest'
import { createECDH, createHash, randomBytes } from 'crypto'
import { readFileSync } from 'fs'
import { join } from 'path'
import {
  ELTERN_GERAETE_HOECHSTENS, ENDPUNKT_MAX, GERAETEKENNUNG, PROBE_ABSTAND_MS, PUSH_DIENSTE,
  TEXT_DIENST, TEXT_UNGUELTIG, TEXT_ZU_VIELE, aboPruefen, endpunktPruefen, geraetekennung,
} from '../kita/elternpush'
import { SENDE_FRIST_MS, probeErlaubt, sendeAnEltern, serverschluessel } from '../kita/elternpushdaten'
import { probeAufsTelefon } from '../kita/elterntexte'

/**
 * §375 Mitteilungen aufs Telefon der Eltern — die Regeln und der Versand.
 *
 * Der Versand wird hier mit einem Lager und einem Versand geprüft, die nichts
 * anfassen: Keine Prüfung darf einen echten Push-Dienst anrufen. Was an der
 * Schnittstelle steht, prüft `pruefungen/at-kita-eltern-push.mjs`.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const ohneKommentare = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** Ein Schlüsselpaar, wie ein Browser es liefert — echt erzeugt, nicht abgetippt. */
const schluessel = () => ({
  p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
  auth: randomBytes(16).toString('base64url'),
})
const GOOGLE = 'https://fcm.googleapis.com/fcm/send/dVx3:APA91bH-pruefung_0123'
const ECHTE = [
  GOOGLE,
  'https://fcm.googleapis.com/wp/dVx3pruefung0123',
  'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABpruefung-_0123',
  'https://web.push.apple.com/QGuQpruefung0123',
  'https://wns2-par02p.notify.windows.com/w/?token=AwYAAACpruefung%2b0123',
]

describe('§375 Wohin der Server schickt: nur zu bekannten Push-Diensten', () => {
  it('die Adressen der vier Dienste gehen durch — mit Pfad und, bei Microsoft, mit Abfrage', () => {
    for (const adresse of ECHTE) expect(endpunktPruefen(adresse), adresse).toMatchObject({ ok: true, endpoint: adresse })
  })

  it('jeder Dienst der Liste: sein Name geht, ein Name, der nur so anfängt oder so aufhört, nicht', () => {
    expect(PUSH_DIENSTE.length).toBe(4)
    for (const d of PUSH_DIENSTE) {
      expect(endpunktPruefen(`https://${d.host}/x`).ok, d.host).toBe(true)
      expect(endpunktPruefen(`https://${d.host}.angreifer.example/x`).ok, `${d.host}.angreifer.example`).toBe(false)
      expect(endpunktPruefen(`https://angreifer${d.host}/x`).ok, `angreifer${d.host}`).toBe(false)
      expect(endpunktPruefen(`https://angreifer.example/${d.host}`).ok, `…/${d.host}`).toBe(false)
      expect(endpunktPruefen(`https://angreifer.example/?${d.host}`).ok, `…?${d.host}`).toBe(false)
    }
  })

  it('ein Rechner UNTERHALB des Namens geht nur dort, wo der Dienst so verteilt (Apple, Microsoft)', () => {
    const mit = PUSH_DIENSTE.filter(d => d.mitUnterdomains).map(d => d.von).sort()
    expect(mit).toEqual(['Apple', 'Microsoft'])
    for (const d of PUSH_DIENSTE) {
      expect(endpunktPruefen(`https://irgendwas.${d.host}/x`).ok, `irgendwas.${d.host}`).toBe(d.mitUnterdomains)
    }
  })

  it('nur https, kein eigener Port, keine Zugangsdaten in der Adresse', () => {
    expect(endpunktPruefen('http://fcm.googleapis.com/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('https://fcm.googleapis.com:8443/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('https://fcm.googleapis.com@angreifer.example/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('https://nutzer:geheim@fcm.googleapis.com/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('wss://fcm.googleapis.com/fcm/send/x').ok).toBe(false)
  })

  it('keine Adresse im eigenen Netz und keine, die nur eine Nummer ist', () => {
    for (const adresse of [
      'https://localhost/x', 'https://127.0.0.1/x', 'https://10.0.0.5/x', 'https://169.254.169.254/latest/meta-data',
      'https://[::1]/x', 'https://postgres.railway.internal/x', 'https://push.example.invalid/x',
    ]) expect(endpunktPruefen(adresse).ok, adresse).toBe(false)
  })

  it('die Adresse muss in ihrer Grundform dastehen — was das Lesen stillschweigend glättet, kommt nicht aus einem Browser', () => {
    expect(endpunktPruefen('https://FCM.googleapis.com/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('https://fcm.googleapis.com/fcm/\nsend/x').ok).toBe(false)
    expect(endpunktPruefen(' https://fcm.googleapis.com/fcm/send/x').ok).toBe(false)
    expect(endpunktPruefen('https://fcm.googleapis.com').ok).toBe(false)
    expect(endpunktPruefen('https://fcm.googleapis.com./fcm/send/x').ok).toBe(false)
    // GEGENPROBE: dieselbe Adresse, wie ein Browser sie schriebe.
    expect(endpunktPruefen('https://fcm.googleapis.com/fcm/send/x').ok).toBe(true)
  })

  it('kein Text, ein leerer und ein überlanger sind keine Adresse', () => {
    for (const wert of [undefined, null, 7, {}, [], '', 'fcm.googleapis.com/fcm/send/x', 'gar keine Adresse']) {
      expect(endpunktPruefen(wert).ok, String(wert)).toBe(false)
    }
    const lang = 'https://fcm.googleapis.com/' + 'a'.repeat(ENDPUNKT_MAX)
    expect(endpunktPruefen(lang).ok).toBe(false)
    // GEGENPROBE: genau an der Grenze geht sie noch.
    const grenze = 'https://fcm.googleapis.com/' + 'a'.repeat(ENDPUNKT_MAX - 'https://fcm.googleapis.com/'.length)
    expect(grenze.length).toBe(ENDPUNKT_MAX)
    expect(endpunktPruefen(grenze).ok).toBe(true)
  })

  it('zu einer abgewiesenen Adresse nennt die Prüfung den Namen des Rechners — für das Protokoll des Servers', () => {
    expect(endpunktPruefen('https://push.neuer-browser.example/abc')).toEqual({ ok: false, host: 'push.neuer-browser.example' })
    expect(endpunktPruefen('gar keine Adresse')).toEqual({ ok: false, host: null })
  })
})

describe('§375 Was der Browser beim Einschalten schickt', () => {
  it('ein echtes Schlüsselpaar hat genau die Form, die geprüft wird — zwanzig Mal erzeugt', () => {
    for (let i = 0; i < 20; i++) {
      const s = schluessel()
      const p = aboPruefen({ endpoint: GOOGLE, expirationTime: null, keys: s })
      expect(p, JSON.stringify(s)).toEqual({ ok: true, abo: { endpoint: GOOGLE, ...s } })
    }
  })

  it('Füllzeichen am Ende der Schlüssel werden abgenommen, sonst nichts verändert', () => {
    const s = schluessel()
    const p = aboPruefen({ endpoint: GOOGLE, keys: { p256dh: s.p256dh + '=', auth: s.auth + '==' } })
    expect(p).toEqual({ ok: true, abo: { endpoint: GOOGLE, ...s } })
  })

  it('unvollständig: kein Rumpf, keine Adresse, keine Schlüssel, ein Schlüssel der falschen Länge oder mit fremden Zeichen', () => {
    const s = schluessel()
    const falsch: unknown[] = [
      null, undefined, 'text', 7, [], {},
      { keys: s }, { endpoint: GOOGLE }, { endpoint: GOOGLE, keys: 'text' }, { endpoint: 7, keys: s },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh } }, { endpoint: GOOGLE, keys: { auth: s.auth } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh.slice(0, -1), auth: s.auth } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh + 'A', auth: s.auth } },
      { endpoint: GOOGLE, keys: { p256dh: 'A' + s.p256dh.slice(1), auth: s.auth } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh, auth: s.auth.slice(0, -1) } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh, auth: s.auth + 'A' } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh.slice(0, 40) + '+' + s.p256dh.slice(41), auth: s.auth } },
      { endpoint: GOOGLE, keys: { p256dh: s.p256dh, auth: s.auth.slice(0, 10) + '/' + s.auth.slice(11) } },
    ]
    for (const roh of falsch) {
      expect(aboPruefen(roh), JSON.stringify(roh)).toEqual({ ok: false, code: 'ungueltig', text: TEXT_UNGUELTIG, host: null })
    }
  })

  it('ein Dienst, den die Liste nicht kennt, ist ein ANDERER Satz — mit dem Namen des Rechners', () => {
    const p = aboPruefen({ endpoint: 'https://push.neuer-browser.example/abc', keys: schluessel() })
    expect(p).toEqual({ ok: false, code: 'dienst', text: TEXT_DIENST, host: 'push.neuer-browser.example' })
  })

  it('erst die Form, dann der Dienst: kaputte Schlüssel an einer fremden Adresse sind „unvollständig"', () => {
    const p = aboPruefen({ endpoint: 'https://push.neuer-browser.example/abc', keys: { p256dh: 'x', auth: 'y' } })
    expect(p).toMatchObject({ ok: false, code: 'ungueltig' })
  })

  it('die Sätze an die Eltern stehen in der Sie-Form und nennen die Zahl der Geräte', () => {
    for (const satz of [TEXT_UNGUELTIG, TEXT_DIENST, TEXT_ZU_VIELE]) {
      expect(/(^|[^A-Za-zÄÖÜäöüß])(du|dich|dir|dein|deine|deinen)([^A-Za-zÄÖÜäöüß]|$)/.test(satz), satz).toBe(false)
      expect(/\bSie\b|\bIhre?\b/.test(satz), satz).toBe(true)
    }
    expect(TEXT_ZU_VIELE).toContain(`auf ${ELTERN_GERAETE_HOECHSTENS} Geräten`)
    expect(ELTERN_GERAETE_HOECHSTENS).toBe(5)
  })
})

describe('§375 Die Kennung eines Geräts', () => {
  it('der Anfang der SHA-256-Summe der Adresse: 16 Zeichen — nachgerechnet mit einer zweiten Bibliothek', async () => {
    for (const adresse of ECHTE) {
      const kennung = await geraetekennung(adresse)
      expect(kennung).toBe(createHash('sha256').update(adresse, 'utf8').digest('hex').slice(0, 16))
      expect(GERAETEKENNUNG.test(kennung), kennung).toBe(true)
    }
  })

  it('dieselbe Adresse gibt dieselbe Kennung, jede andere eine andere', async () => {
    const alle = await Promise.all(ECHTE.map(geraetekennung))
    expect(new Set(alle).size).toBe(ECHTE.length)
    expect(await geraetekennung(GOOGLE)).toBe(alle[0])
    expect(await geraetekennung(GOOGLE + 'x')).not.toBe(alle[0])
  })

  it('was eine Kennung ist und was nicht', () => {
    expect(GERAETEKENNUNG.test('0123456789abcdef')).toBe(true)
    for (const nein of ['', '0123456789abcde', '0123456789abcdef0', '0123456789ABCDEF', '0123456789abcdeg', ' 0123456789abcdef']) {
      expect(GERAETEKENNUNG.test(nein), nein).toBe(false)
    }
  })
})

// ── Der Versand, mit einem Lager und einem Versand, die nichts anfassen ─────

interface Zeile { id: string; userId: string; endpoint: string; p256dh: string; auth: string }
const zeile = (id: string, userId: string, endpoint: string): Zeile => ({ id, userId, endpoint, ...schluessel() })
const SERVER = { subject: 'mailto:pruefung@example.org', publicKey: 'oeffentlich', privateKey: 'privat' }
const M = { titel: 'Titel der Mitteilung', text: 'Der Text der Mitteilung.', url: '/eltern' }

function aufbau(zeilen: Zeile[], antwort: (endpoint: string) => number | Error = () => 201) {
  const gefragt: string[][] = []
  const entfernt: string[] = []
  const gesendet: { endpoint: string; keys: { p256dh: string; auth: string }; inhalt: string; optionen: Record<string, unknown> }[] = []
  return {
    gefragt, entfernt, gesendet,
    mit: {
      schluessel: SERVER as typeof SERVER | null,
      lager: {
        finden: async (userIds: string[]) => { gefragt.push(userIds); return zeilen.filter(z => userIds.includes(z.userId)) },
        entfernen: async (id: string) => { entfernt.push(id) },
      },
      senden: async (an: { endpoint: string; keys: { p256dh: string; auth: string } }, inhalt: string, optionen: object) => {
        gesendet.push({ endpoint: an.endpoint, keys: an.keys, inhalt, optionen: optionen as Record<string, unknown> })
        const a = antwort(an.endpoint)
        if (a instanceof Error) throw a
        if (a >= 400) throw Object.assign(new Error(`HTTP ${a}`), { statusCode: a })
        return { statusCode: a }
      },
    },
  }
}
const adr = (n: number) => `https://fcm.googleapis.com/fcm/send/geraet-${n}`

describe('§375 Der Versand: an die Geräte der genannten Konten — und nur an die', () => {
  it('jedes Gerät jedes genannten Kontos bekommt die Mitteilung, kein Gerät eines anderen', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1)), zeile('2', 'mutter', adr(2)), zeile('3', 'vater', adr(3)), zeile('4', 'fremd', adr(4))])
    const v = await sendeAnEltern(['mutter', 'vater'], M, { ttlSekunden: 60 }, a.mit)
    expect(a.gesendet.map(g => g.endpoint).sort()).toEqual([adr(1), adr(2), adr(3)])
    expect(v).toEqual({ geraete: 3, angenommen: 3 })
  })

  it('zu jedem Gerät gehen SEINE Schlüssel mit', async () => {
    const z = [zeile('1', 'mutter', adr(1)), zeile('2', 'vater', adr(2))]
    const a = aufbau(z)
    await sendeAnEltern(['mutter', 'vater'], M, { ttlSekunden: 60 }, a.mit)
    for (const g of a.gesendet) {
      const eigene = z.find(x => x.endpoint === g.endpoint)!
      expect(g.keys).toEqual({ p256dh: eigene.p256dh, auth: eigene.auth })
    }
    expect(a.gesendet.length).toBe(2)
  })

  it('ein Konto, das zweimal genannt ist, bekommt die Mitteilung einmal', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    const v = await sendeAnEltern(['mutter', 'mutter', 'mutter'], M, { ttlSekunden: 60 }, a.mit)
    expect(a.gefragt).toEqual([['mutter']])
    expect(a.gesendet.length).toBe(1)
    expect(v).toEqual({ geraete: 1, angenommen: 1 })
  })

  it('niemand genannt: Es wird nicht einmal nachgesehen', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    expect(await sendeAnEltern([], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 0, angenommen: 0 })
    expect(a.gefragt).toEqual([])
    expect(a.gesendet).toEqual([])
  })

  it('ein Konto ohne Gerät: nichts geht hinaus, und das ist kein Fehler', async () => {
    const a = aufbau([zeile('1', 'fremd', adr(1))])
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 0, angenommen: 0 })
    expect(a.gesendet).toEqual([])
  })
})

describe('§375 Der Versand: was hinausgeht', () => {
  it('der Inhalt ist genau Titel, Text und Ziel — unter den Namen, die der Dienstarbeiter liest', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)
    expect(JSON.parse(a.gesendet[0].inhalt)).toEqual({ title: M.titel, body: M.text, url: M.url })
    const sw = lies('public/sw.js')
    const push = sw.slice(sw.indexOf("self.addEventListener('push'"), sw.indexOf("self.addEventListener('notificationclick'"))
    expect(sw.indexOf("self.addEventListener('push'")).toBeGreaterThan(0)
    for (const feld of ['data.title', 'data.body', 'data.url']) expect(push, feld).toContain(feld)
  })

  it('die Aufbewahrung beim Dienst ist die genannte — nicht die vier Wochen, die ohne Angabe gälten', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 120 }, a.mit)
    expect(a.gesendet[0].optionen.TTL).toBe(120)
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 7200 }, a.mit)
    expect(a.gesendet[1].optionen.TTL).toBe(7200)
  })

  it('dringend heißt „high", sonst „normal"', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 60, dringend: true }, a.mit)
    expect(a.gesendet.map(g => g.optionen.urgency)).toEqual(['normal', 'high'])
  })

  it('der Server gibt dem Versand eine Frist von fünf Sekunden mit und weist sich mit seinem Schlüssel aus', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))])
    await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)
    expect(SENDE_FRIST_MS).toBe(5000)
    expect(a.gesendet[0].optionen.timeout).toBe(SENDE_FRIST_MS)
    expect(a.gesendet[0].optionen.vapidDetails).toEqual(SERVER)
  })
})

describe('§375 Der Versand: was danach gilt', () => {
  it('angenommen ist, was der Dienst mit 2xx beantwortet', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1)), zeile('2', 'mutter', adr(2)), zeile('3', 'mutter', adr(3))],
      e => e === adr(1) ? 201 : e === adr(2) ? 200 : 301)
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 3, angenommen: 2 })
    expect(a.entfernt).toEqual([])
  })

  it('ein Gerät, das es laut Dienst nicht mehr gibt (404, 410), wird ausgetragen', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1)), zeile('2', 'mutter', adr(2)), zeile('3', 'mutter', adr(3))],
      e => e === adr(1) ? 404 : e === adr(2) ? 410 : 201)
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 3, angenommen: 1 })
    expect(a.entfernt.sort()).toEqual(['1', '2'])
  })

  it('bei jedem ANDEREN Fehler bleibt das Gerät — ein Dienst, der gerade nicht antwortet, ist kein Grund', async () => {
    const fehler = [400, 401, 403, 413, 429, 500, 502, 503]
    const a = aufbau([...fehler.map((_, i) => zeile(String(i), 'mutter', adr(i))), zeile('netz', 'mutter', adr(99))],
      e => e === adr(99) ? new Error('getaddrinfo ENOTFOUND') : fehler[Number(e.split('-').pop())])
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 9, angenommen: 0 })
    expect(a.gesendet.length).toBe(9)
    expect(a.entfernt).toEqual([])
  })

  it('ein Gerät, das scheitert, hält die anderen nicht auf', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1)), zeile('2', 'mutter', adr(2)), zeile('3', 'vater', adr(3))],
      e => e === adr(2) ? new Error('Zeit abgelaufen') : 201)
    expect(await sendeAnEltern(['mutter', 'vater'], M, { ttlSekunden: 60 }, a.mit)).toEqual({ geraete: 3, angenommen: 2 })
  })
})

describe('§375 Der Versand: was er nie tut', () => {
  it('eine Adresse aufrufen, die nicht zu einem bekannten Dienst gehört — auch wenn sie in der Tabelle steht', async () => {
    const a = aufbau([
      zeile('1', 'mutter', 'https://postgres.railway.internal/x'), zeile('2', 'mutter', 'http://fcm.googleapis.com/fcm/send/x'),
      zeile('3', 'mutter', 'https://push.example.invalid/x'), zeile('4', 'mutter', adr(4)),
    ])
    const v = await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, a.mit)
    expect(a.gesendet.map(g => g.endpoint)).toEqual([adr(4)])
    // Gezählt werden sie als Geräte des Kontos; angenommen hat sie niemand, und ausgetragen werden sie nicht.
    expect(v).toEqual({ geraete: 4, angenommen: 1 })
    expect(a.entfernt).toEqual([])
  })

  it('ohne den Schlüssel des Servers geht nichts hinaus — die Geräte werden trotzdem gezählt', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1)), zeile('2', 'mutter', adr(2))])
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, { ...a.mit, schluessel: null })).toEqual({ geraete: 2, angenommen: 0 })
    expect(a.gesendet).toEqual([])
  })

  it('scheitern: weder am Lager noch am Austragen', async () => {
    const a = aufbau([zeile('1', 'mutter', adr(1))], () => 410)
    const kaputt = { ...a.mit, lager: { finden: async () => { throw new Error('Datenbank weg') }, entfernen: async () => undefined } }
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, kaputt)).toEqual({ geraete: 0, angenommen: 0 })
    const halb = { ...a.mit, lager: { finden: a.mit.lager.finden, entfernen: async () => { throw new Error('Datenbank weg') } } }
    expect(await sendeAnEltern(['mutter'], M, { ttlSekunden: 60 }, halb)).toEqual({ geraete: 1, angenommen: 0 })
  })
})

describe('§375 Der Schlüssel des Servers und die Probe', () => {
  it('der Schlüssel ist da, wenn BEIDE Teile gesetzt sind — sonst nicht', () => {
    expect(serverschluessel({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_SUBJECT: 'mailto:x@example.org' }))
      .toEqual({ subject: 'mailto:x@example.org', publicKey: 'a', privateKey: 'b' })
    expect(serverschluessel({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b' })?.subject).toMatch(/^mailto:/)
    expect(serverschluessel({ VAPID_PUBLIC_KEY: 'a' })).toBeNull()
    expect(serverschluessel({ VAPID_PRIVATE_KEY: 'b' })).toBeNull()
    expect(serverschluessel({ VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: 'b' })).toBeNull()
    expect(serverschluessel({})).toBeNull()
  })

  it('eine Probe je Konto und Abstand: die zweite wartet, die nach dem Abstand geht, ein anderes Konto ist nicht betroffen', () => {
    const t0 = 1_800_000_000_000
    expect(PROBE_ABSTAND_MS).toBe(20_000)
    expect(probeErlaubt('probe-konto-a', t0)).toBe(true)
    expect(probeErlaubt('probe-konto-a', t0 + 1)).toBe(false)
    expect(probeErlaubt('probe-konto-a', t0 + PROBE_ABSTAND_MS - 1)).toBe(false)
    expect(probeErlaubt('probe-konto-b', t0 + 1)).toBe(true)
    expect(probeErlaubt('probe-konto-a', t0 + PROBE_ABSTAND_MS)).toBe(true)
  })

  it('eine abgewiesene Probe verlängert die Wartezeit nicht', () => {
    const t0 = 1_800_000_100_000
    expect(probeErlaubt('probe-konto-c', t0)).toBe(true)
    expect(probeErlaubt('probe-konto-c', t0 + PROBE_ABSTAND_MS - 1)).toBe(false)
    expect(probeErlaubt('probe-konto-c', t0 + PROBE_ABSTAND_MS)).toBe(true)
  })

  it('der Text der Probe passt auf einen Sperrbildschirm und nennt niemanden', () => {
    const t = probeAufsTelefon()
    expect(t.titel.length).toBeLessThanOrEqual(40)
    expect(t.text.length).toBeLessThanOrEqual(120)
    expect(t.titel).toBe('Mitteilungen sind eingeschaltet')
    expect(probeAufsTelefon.length).toBe(0)
  })
})

describe('§375 Mitteilungen aufs Telefon der Eltern (Quelltext)', () => {
  const routen = ['src/app/api/eltern/push/route.ts', 'src/app/api/eltern/push/probe/route.ts']
  const daten = ohneKommentare(lies('src/lib/kita/elternpushdaten.ts'))

  it('jede Schnittstelle fragt zuerst, ob das Konto Elternrechte hat', () => {
    let gezaehlt = 0
    for (const pfad of routen) {
      const q = ohneKommentare(lies(pfad))
      const koepfe = Array.from(q.matchAll(/export async function (GET|POST|DELETE|PUT|PATCH)\(req: NextRequest\) \{\n {2}const e = await requireEltern\(req\)\n {2}if \(e instanceof NextResponse\) return e\n/g))
      const alle = Array.from(q.matchAll(/export async function (GET|POST|DELETE|PUT|PATCH)\(/g))
      expect(koepfe.length, pfad).toBe(alle.length)
      gezaehlt += alle.length
    }
    expect(gezaehlt).toBe(4)
  })

  it('das Konto kommt aus der Anmeldung — keine Schnittstelle liest eines aus der Anfrage', () => {
    for (const pfad of routen) {
      const q = ohneKommentare(lies(pfad))
      expect(/userId\s*[:=]\s*(b|body|p|roh)\b/.test(q), pfad).toBe(false)
      expect(/\b(b|body)\??\.userId\b/.test(q), pfad).toBe(false)
      for (const m of Array.from(q.matchAll(/\b(geraeteVon|geraetAusschalten|probeErlaubt)\(([^,)]+)/g))) {
        expect(m[2].trim(), `${pfad}: ${m[0]}`).toBe('e.session.userId')
      }
    }
    const q = ohneKommentare(lies(routen[0]))
    expect(q).toContain('geraetEinschalten({ userId: e.session.userId, customerId: e.customerId }, p.abo)')
    expect(ohneKommentare(lies(routen[1]))).toContain('[e.session.userId], {')
  })

  it('die Liste der Geräte nennt Kennung und Datum — nicht die Adresse', () => {
    const anfang = daten.indexOf('export async function geraeteVon(')
    expect(anfang).toBeGreaterThan(0)
    const f = daten.slice(anfang, daten.indexOf('\n}\n', anfang))
    expect(f).toContain('select: { endpoint: true, createdAt: true }')
    expect(f).toContain('({ kennung: await geraetekennung(z.endpoint), seit: z.createdAt })')
  })

  it('ausgeschaltet werden nur EIGENE Geräte: Das Konto steht auch am Löschen selbst', () => {
    const anfang = daten.indexOf('export async function geraetAusschalten(')
    expect(anfang).toBeGreaterThan(0)
    const f = daten.slice(anfang, daten.indexOf('\n}\n', anfang))
    expect(f).toContain("prisma.kitaElterngeraet.findMany({ where: { userId }, select: { id: true, endpoint: true } })")
    expect(f).toContain('prisma.kitaElterngeraet.deleteMany({ where: { userId, id: { in: ids } } })')
  })

  it('die Höchstzahl wird hinter der Sperre des Kontos gezählt — die Sperre ist das Erste in der Transaktion', () => {
    const anfang = daten.indexOf('export async function geraetEinschalten(')
    expect(anfang).toBeGreaterThan(0)
    const f = daten.slice(anfang, daten.indexOf('\n}\n', anfang))
    const sperre = f.indexOf("const einmal = () => prisma.$transaction(async db => {\n    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-elterngeraet:' + konto.userId}))`\n")
    const zaehlen = f.indexOf('await db.kitaElterngeraet.count({ where: { userId: konto.userId } })')
    expect(sperre).toBeGreaterThan(0)
    expect(zaehlen).toBeGreaterThan(sperre)
  })

  it('vor dem Versand wird die Adresse noch einmal geprüft — vor dem Aufruf, nicht danach', () => {
    const anfang = daten.indexOf('export async function sendeAnEltern(')
    expect(anfang).toBeGreaterThan(0)
    const f = daten.slice(anfang, daten.indexOf('\n}\n', anfang))
    const pruefung = f.indexOf('if (!endpunktPruefen(z.endpoint).ok) return false')
    const aufruf = f.indexOf('await senden({ endpoint: z.endpoint')
    expect(pruefung).toBeGreaterThan(0)
    expect(aufruf).toBeGreaterThan(pruefung)
  })

  it('mit dem letzten Kind gehen die Geräte — bei jedem Konto, also VOR der Frage nach der Rolle', () => {
    const q = ohneKommentare(lies('src/lib/kita/loeschkonzept.ts'))
    const anfang = q.indexOf('export async function elternkontoAufraeumen(')
    expect(anfang).toBeGreaterThan(0)
    const f = q.slice(anfang, q.indexOf('\n}\n', anfang))
    const geraete = f.indexOf('if (noch === 0) await prisma.kitaElterngeraet.deleteMany({ where: { userId } })')
    const rolle = f.indexOf("konto.role !== 'sorgeberechtigt'")
    expect(geraete).toBeGreaterThan(0)
    expect(rolle).toBeGreaterThan(geraete)
  })

  it('der Tageslauf lässt die Geräte der Konten stehen, die es gibt UND die an einem Kind hängen', () => {
    const q = ohneKommentare(lies('src/lib/kita/loeschkonzept.ts'))
    const anfang = q.indexOf('export async function kitaAufraeumen(')
    expect(anfang).toBeGreaterThan(0)
    const f = q.slice(anfang, q.indexOf('const unterwegs = new Set'))
    expect(f).toContain('where: { customerId, userId: { not: null } }, select: { userId: true }, distinct: [\'userId\'],')
    expect(f).toContain('where: { id: { in: verknuepft } }, select: { id: true },')
    expect(f).toContain('where: { customerId, userId: { notIn: vorhanden } },')
  })

  it('die Auskunft zu einem Kind nennt das Datum eines Geräts — nicht das Konto und nicht die Adresse', () => {
    const q = ohneKommentare(lies('src/lib/kita/loeschkonzept.ts'))
    const anfang = q.indexOf('  KitaElterngeraet: async id => {')
    expect(anfang).toBeGreaterThan(0)
    const f = q.slice(anfang, q.indexOf('\n  },\n', anfang))
    expect(f).toContain('select: { createdAt: true }')
    expect(f).toContain('return geraete.map(g => ({ eingeschaltetAm: g.createdAt }))')
  })

  it('die Bedienoberfläche der Leitung nennt die Zahl im Bericht des Tageslaufs', () => {
    expect(lies('src/lib/kita/loeschkonzept.ts')).toContain('geraeteGeloescht: number')
    expect(lies('src/components/kita/KitaFristen.tsx'))
      .toContain("geraeteGeloescht: 'Geräte für Mitteilungen entfernt, deren Zugang an keinem Kind mehr hing'")
  })
})
