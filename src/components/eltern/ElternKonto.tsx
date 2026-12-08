'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserRound, Lock, Mail, ShieldCheck, LogOut, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { PasswordStrength } from '@/components/ui/PasswordStrength'

/**
 * §305 Das Konto eines Elternteils.
 *
 * EIGENE SEITE, nicht „Mein Konto" der Beschäftigten: Dort stehen
 * Lohnauskunft, Löschantrag und drei Wege zum zweiten Faktor, in der Sprache
 * eines Arbeitsplatzes. Eltern brauchen vier Dinge — Name, Kennwort, einen
 * zweiten Schritt beim Anmelden, Abmelden — und einen Absatz darüber, was
 * gespeichert ist.
 *
 * DER ZWEITE SCHRITT: NUR DER CODE PER E-MAIL
 * Er braucht nichts, was Eltern nicht schon haben: Über diese Adresse kam
 * die Einladung, mit der der Zugang entstanden ist. Eine Authenticator-App
 * ist stärker — und die Stelle, an der die meisten aufgeben.
 */
export function ElternKonto() {
  const { user, logout, aktualisieren } = useAuth()
  const router = useRouter()

  const [name, setName] = useState(user?.name ?? '')
  const [nameMeldung, setNameMeldung] = useState<{ text: string; gut: boolean } | null>(null)
  const [alt, setAlt] = useState('')
  const [neu, setNeu] = useState('')
  const [nochmal, setNochmal] = useState('')
  const [pwMeldung, setPwMeldung] = useState<{ text: string; gut: boolean } | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  const [code, setCode] = useState<boolean | null>(null)
  const [codeFehler, setCodeFehler] = useState('')

  // Beschäftigte verwalten ihr Konto dort, wo es hingehört.
  useEffect(() => {
    if (user && user.role !== 'sorgeberechtigt') router.replace('/account')
  }, [user, router])

  useEffect(() => {
    fetch('/api/auth/2fa/status')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setCode(!!d.emailOtpEnabled) })
      .catch(() => undefined)
  }, [])

  if (!user || user.role !== 'sorgeberechtigt') return null

  const profil = async (daten: Record<string, string>) => {
    const r = await fetch('/api/auth/profile', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
    }).catch(() => null)
    return { ok: !!r?.ok, body: await r?.json().catch(() => ({})) ?? {} }
  }

  const nameSpeichern = async () => {
    setNameMeldung(null); setArbeitet(true)
    const r = await profil({ name })
    setArbeitet(false)
    if (r.ok) { setNameMeldung({ text: 'Gespeichert.', gut: true }); await aktualisieren() }
    else setNameMeldung({ text: r.body.error ?? 'Der Name konnte nicht gespeichert werden.', gut: false })
  }

  const kennwortAendern = async () => {
    setPwMeldung(null)
    if (neu !== nochmal) { setPwMeldung({ text: 'Die beiden neuen Kennwörter stimmen nicht überein.', gut: false }); return }
    setArbeitet(true)
    const r = await profil({ currentPassword: alt, newPassword: neu })
    setArbeitet(false)
    if (r.ok) {
      setAlt(''); setNeu(''); setNochmal('')
      setPwMeldung({ text: 'Das Kennwort ist geändert.', gut: true })
    } else setPwMeldung({ text: r.body.error ?? 'Das Kennwort konnte nicht geändert werden.', gut: false })
  }

  const codeSchalten = async (aktiv: boolean) => {
    setCodeFehler('')
    const r = await fetch('/api/auth/2fa/email', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aktiv }),
    }).catch(() => null)
    const d = await r?.json().catch(() => ({})) ?? {}
    if (r?.ok) setCode(!!d.emailOtpEnabled)
    else setCodeFehler(d.error ?? 'Das hat nicht geklappt.')
  }

  const hinweis = (m: { text: string; gut: boolean } | null) => m && (
    <p role="status" className={`text-sm flex items-center gap-1.5 ${m.gut ? 'text-teal-700' : 'text-red-700'}`}>
      {m.gut && <CheckCircle2 size={14} />} {m.text}
    </p>
  )

  return (
    <div className="space-y-4" data-eltern="konto">
      <h1 className="text-xl font-bold text-navy">Mein Konto</h1>

      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <h2 className="font-semibold text-navy flex items-center gap-2"><UserRound size={16} className="text-teal-600" /> Zugang</h2>
        <Input label="Name" name="konto-name" value={name} onChange={e => { setName(e.target.value); setNameMeldung(null) }} />
        <div>
          <p className="text-sm font-semibold text-navy mb-1.5">E-Mail-Adresse</p>
          <p className="h-11 px-3.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-600 flex items-center gap-2">
            <Mail size={14} className="text-gray-400 shrink-0" /> <span className="truncate">{user.email}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1.5">
            Mit dieser Adresse melden Sie sich an. Ändern kann sie die Einrichtung — sie lädt
            Sie dann an die neue Adresse ein.
          </p>
        </div>
        {hinweis(nameMeldung)}
        <Button variant="secondary" disabled={arbeitet || !name.trim() || name.trim() === user.name}
          onClick={nameSpeichern}>Namen speichern</Button>
      </section>

      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3" data-eltern="kennwort">
        <h2 className="font-semibold text-navy flex items-center gap-2"><Lock size={16} className="text-teal-600" /> Kennwort ändern</h2>
        <Input label="Bisheriges Kennwort" type="password" name="kennwort-alt" autoComplete="current-password"
          value={alt} onChange={e => setAlt(e.target.value)} />
        <div>
          <Input label="Neues Kennwort" type="password" name="kennwort-neu" autoComplete="new-password"
            value={neu} onChange={e => setNeu(e.target.value)} />
          <PasswordStrength password={neu} className="mt-2" />
        </div>
        <Input label="Neues Kennwort wiederholen" type="password" name="kennwort-nochmal" autoComplete="new-password"
          value={nochmal} onChange={e => setNochmal(e.target.value)} />
        {hinweis(pwMeldung)}
        <Button variant="secondary" disabled={arbeitet || !alt || !neu || !nochmal} onClick={kennwortAendern}
          data-eltern="kennwort-aendern">Kennwort ändern</Button>
      </section>

      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2.5" data-eltern="zweiter-schritt">
        {/* Der Schalter steht in der Zeile der Überschrift, der Text darunter
            in voller Breite — neben dem Schalter brach die Adresse mitten im
            Wort um. */}
        <div className="flex items-center gap-3">
          <ShieldCheck size={18} className="text-teal-600 shrink-0" />
          <h2 className="font-semibold text-navy min-w-0 flex-1">Zweiter Schritt beim Anmelden</h2>
          <button
            type="button" role="switch" aria-checked={!!code} aria-label="Code per E-Mail beim Anmelden"
            disabled={code === null} data-eltern="code-schalter"
            onClick={() => void codeSchalten(!code)}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 disabled:opacity-50 ${code ? 'bg-teal-600' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${code ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        </div>
        <p className="text-sm text-gray-600">
          Nach dem Kennwort geben Sie einen sechsstelligen Code ein, den wir an{' '}
          <span className="font-semibold break-all">{user.email}</span> schicken. Wer Ihr Kennwort
          errät, kommt damit trotzdem nicht hinein.
        </p>
        <p className="text-xs text-gray-500" data-eltern="code-stand">
          {code === null ? 'Wird geladen …' : code ? 'Eingeschaltet.' : 'Ausgeschaltet.'}
        </p>
        {codeFehler && <p className="text-sm text-red-700">{codeFehler}</p>}
      </section>

      <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2 text-sm text-gray-600">
        <h2 className="font-semibold text-navy">Was über Sie gespeichert ist</h2>
        <p>
          Zu diesem Zugang: Ihr Name, Ihre E-Mail-Adresse und ein Prüfwert Ihres Kennworts —
          das Kennwort selbst kann niemand lesen. Dazu, was Sie hier tun: Meldungen,
          Abmeldungen und die Abholpersonen, die Sie eintragen.
        </p>
        <p>
          Der Zugang wird gelöscht, sobald die Einrichtung ihn entzieht, und spätestens
          dreißig Tage nach dem Ende der Betreuung. Was zu Ihrem Kind gespeichert ist und wie
          lange, sagt Ihnen die Einrichtung — sie erstellt Ihnen auf Wunsch eine vollständige
          Auskunft.
        </p>
      </section>

      <button
        onClick={() => { logout(); router.push('/login') }} data-eltern="abmelden-konto"
        className="w-full h-12 rounded-2xl border border-gray-200 bg-white text-red-600 font-semibold text-sm flex items-center justify-center gap-2"
      >
        <LogOut size={16} /> Abmelden
      </button>
    </div>
  )
}
