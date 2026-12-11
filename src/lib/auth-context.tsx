'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import type { User } from './types'
import { pushAbmelden } from './nativ'
import { elternGeraetAbmelden } from './eltern-geraet'
import { gemerkteKinderVergessen } from './kita/elternmeldung'
import { verworfeneLeeren } from './warteschlange'

export interface LoginResult {
  ok: boolean
  requiresTOTP?: boolean
  pendingToken?: string
  requiresSMS?: boolean
  /** §196 Der Code kommt per E-Mail. */
  requiresEmail?: boolean
  userId?: string
  error?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<LoginResult>
  loginWithTotp: (pendingToken: string, totpCode: string) => Promise<LoginResult>
  loginWithSms: (userId: string, code: string) => Promise<LoginResult>
  loginWithEmailCode: (userId: string, code: string) => Promise<LoginResult>
  logout: () => void
  /**
   * §290 Die eigenen Angaben neu vom Server holen.
   *
   * GEMELDET: „Wenn ich mein Profilbild ändere, wird eine längere Zeit
   * trotzdem noch das alte angezeigt und nicht richtig aktualisiert —
   * obwohl ich das alte sogar entfernt hatte."
   *
   * Woran es lag: Der angemeldete Mensch steht hier im Zustand und zusätzlich
   * im `sessionStorage`. Gefüllt wird beides EINMAL, beim Aufbau dieses
   * Rahmens — also bei einem vollständigen Seitenaufbau. Wer sein Bild
   * wechselt, ändert damit den Datensatz auf dem Server und die Anzeige auf
   * der Profilseite, aber nicht diese Kopie. Die Leiste zeigte deshalb
   * weiter das alte Bild, und zwar bis zum nächsten echten Neuladen —
   * innerhalb der App kommt das praktisch nie vor, weil zwischen den Seiten
   * nicht neu geladen wird.
   *
   * Es war also nie ein Bild im Zwischenspeicher. Es war eine Kopie, die
   * niemand auffrischt.
   */
  aktualisieren: () => Promise<void>
  /**
   * §313 Die Frage „wer ist angemeldet?" blieb ohne Antwort — weil kein Netz
   * da ist, nicht weil niemand angemeldet wäre.
   *
   * `user` ist in beiden Fällen leer, und für die App der Beschäftigten
   * ändert sich daran nichts. Der Eltern-Bereich muss es aber unterscheiden
   * können: Wer ohne Netz in der Garderobe steht, soll sein Kind melden
   * können (die Meldung wird gemerkt und nachgereicht) und nicht auf einer
   * Anmeldeseite landen, die ohne Netz niemanden anmeldet.
   */
  ohneNetz: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [ohneNetz, setOhneNetz] = useState(false)

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('dienstplan_user')
      if (stored) setUser(JSON.parse(stored))
    } catch {}

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)

    fetch('/api/auth/me', { signal: controller.signal })
      .then(res => {
        // 503 ist die Antwort des Zwischenspeichers der App, wenn die Anfrage
        // das Telefon gar nicht verlassen hat (oder der Server gerade nicht
        // kann). Beides heißt: unbekannt — nicht: abgemeldet.
        if (res.status === 503) setOhneNetz(true)
        return res.ok ? res.json() : { user: null }
      })
      .then(({ user: serverUser }) => {
        if (serverUser) {
          setUser(serverUser)
          sessionStorage.setItem('dienstplan_user', JSON.stringify(serverUser))
        } else {
          setUser(null)
          sessionStorage.removeItem('dienstplan_user')
        }
      })
      .catch(() => { setOhneNetz(true) })
      .finally(() => {
        clearTimeout(timeout)
        setIsLoading(false)
      })
  }, [])

  /*
   * §302 Nach dem Anmelden das Konto noch einmal vom Server holen.
   *
   * Die Antworten von Anmeldung und Authenticator-Code tragen einen
   * gekürzten Benutzer — ohne Kundennamen, ohne Bild und ohne die Angabe, ob
   * der Kunde die Kita-Edition hat. Nur `/api/auth/me` kennt alles. Ohne
   * dieses Nachladen stünde der Menüpunkt „Gruppe" erst nach dem nächsten
   * Neuladen der Seite da: Angemeldet, und die Hälfte fehlt.
   *
   * Der gekürzte Benutzer wird trotzdem sofort gesetzt — die Anmeldung soll
   * nicht auf eine zweite Anfrage warten.
   */
  const nachladen = () => {
    fetch('/api/auth/me')
      .then(res => (res.ok ? res.json() : null))
      .then(daten => {
        if (daten?.user) {
          setUser(daten.user)
          sessionStorage.setItem('dienstplan_user', JSON.stringify(daten.user))
        }
      })
      .catch(() => {})
  }

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) return { ok: false }
      const data = await res.json()
      if (data.requiresTOTP) {
        return { ok: false, requiresTOTP: true, pendingToken: data.pendingToken }
      }
      if (data.requiresSMS) {
        return { ok: false, requiresSMS: true, userId: data.userId }
      }
      if (data.requiresEmail) {
        return { ok: false, requiresEmail: true, userId: data.userId }
      }
      const { user: loggedInUser } = data
      setUser(loggedInUser)
      sessionStorage.setItem('dienstplan_user', JSON.stringify(loggedInUser))
      nachladen()
      return { ok: true }
    } catch {
      return { ok: false }
    }
  }

  const loginWithTotp = async (pendingToken: string, totpCode: string): Promise<LoginResult> => {
    try {
      const res = await fetch('/api/auth/2fa/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingToken, totpCode }),
      })
      if (!res.ok) {
        const data = await res.json()
        return { ok: false, error: data.error }
      }
      const { user: loggedInUser } = await res.json()
      setUser(loggedInUser)
      sessionStorage.setItem('dienstplan_user', JSON.stringify(loggedInUser))
      nachladen()
      return { ok: true }
    } catch {
      return { ok: false }
    }
  }

  const loginWithSms = async (userId: string, code: string): Promise<LoginResult> => {
    try {
      const res = await fetch('/api/auth/2fa/sms-validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code }),
      })
      if (!res.ok) {
        const data = await res.json()
        return { ok: false, error: data.error }
      }
      const meRes = await fetch('/api/auth/me')
      if (meRes.ok) {
        const { user: loggedInUser } = await meRes.json()
        if (loggedInUser) {
          setUser(loggedInUser)
          sessionStorage.setItem('dienstplan_user', JSON.stringify(loggedInUser))
        }
      }
      return { ok: true }
    } catch {
      return { ok: false }
    }
  }
  /**
   * §196 Dasselbe wie oben, nur über die E-Mail-Route.
   *
   * Beide holen nach dem Prüfen `/api/auth/me`, weil die Sitzung als Keks
   * gesetzt wird und die Antwort den Benutzer nicht mitschickt.
   */
  const loginWithEmailCode = async (userId: string, code: string): Promise<LoginResult> => {
    try {
      const res = await fetch('/api/auth/2fa/email-validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code }),
      })
      if (!res.ok) {
        const data = await res.json()
        return { ok: false, error: data.error }
      }
      const meRes = await fetch('/api/auth/me')
      if (meRes.ok) {
        const { user: loggedInUser } = await meRes.json()
        if (loggedInUser) {
          setUser(loggedInUser)
          sessionStorage.setItem('dienstplan_user', JSON.stringify(loggedInUser))
        }
      }
      return { ok: true }
    } catch {
      return { ok: false }
    }
  }


  /**
   * §290 Die Angaben neu holen und ÜBERALL hinterlegen — Zustand und
   * `sessionStorage`. Nur eins von beidem zu setzen hieße, dass der nächste
   * Seitenaufbau das alte Bild zurückholt.
   */
  const aktualisieren = async () => {
    try {
      const res = await fetch('/api/auth/me')
      // 503 bleibt „unbekannt" — es ändert sich nichts.
      if (res.status === 503) return
      if (!res.ok) {
        // Der Server hat geantwortet, und zwar: niemand angemeldet. Damit
        // steht fest, woran es liegt — am Netz nicht.
        setOhneNetz(false)
        return
      }
      const { user: frisch } = await res.json()
      /*
       * „Netz ist wieder da" und „wer angemeldet ist" im SELBEN Augenblick.
       *
       * Die erste Fassung meldete „Netz da", sobald die Antwort eintraf, und
       * setzte das Konto erst, nachdem sie gelesen war. Dazwischen lag ein
       * Bild, in dem galt: Netz da, niemand angemeldet — und der
       * Eltern-Bereich schickte genau in diesem Bild zur Anmeldung. Wer ohne
       * Netz gemeldet hatte, stand beim Wiederkommen des Netzes auf der
       * Anmeldeseite. Im Entwicklungsmodus fiel das nicht auf (dort sind die
       * Bilder langsamer); gefunden hat es der Lauf gegen den fertigen Bau.
       */
      if (frisch) {
        setUser(frisch)
        sessionStorage.setItem('dienstplan_user', JSON.stringify(frisch))
      }
      setOhneNetz(false)
    } catch { /* Ohne Netz bleibt der letzte Stand stehen. */ }
  }

  const logout = () => {
    // §139 Zuerst das Gerät austragen, dann abmelden — danach fehlt die
    // Sitzung, und der Eintrag bliebe für immer stehen. Auf einem geteilten
    // Diensttelefon bekäme der Nachfolger sonst die Meldungen des Vorgängers.
    // §379 Dasselbe für die Mitteilungen an Eltern: Wer sich abmeldet, gibt
    // das Gerät aus der Hand. Beide scheitern nie nach außen; hier stand nur
    // `pushAbmelden()`.
    Promise.all([pushAbmelden(), elternGeraetAbmelden()]).finally(() => {
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    })
    setUser(null)
    sessionStorage.removeItem('dienstplan_user')
    // §313 Was sich dieses Telefon für den Fall ohne Netz über Kinder gemerkt
    // hat (Vornamen), geht mit der Abmeldung.
    gemerkteKinderVergessen()
    // Die Hinweise auf Verworfenes gehörten zu dem, der gerade geht.
    verworfeneLeeren()
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginWithTotp, loginWithSms, loginWithEmailCode, logout, aktualisieren, ohneNetz }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
