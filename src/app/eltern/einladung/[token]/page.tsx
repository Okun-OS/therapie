'use client'

import { useEffect, useState } from 'react'
import { Lock, Mail, AlertCircle, CheckCircle2, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/ui/Logo'
import { PasswordStrength } from '@/components/ui/PasswordStrength'
import { RUECKWEG_SCHLUESSEL } from '@/lib/startpfad'

/**
 * §305 Die Einladung zum Eltern-Zugang annehmen.
 *
 * OHNE ANMELDUNG ERREICHBAR — wer eingeladen wird, hat noch kein Konto. Die
 * Seite liegt deshalb außerhalb des Eltern-Bereichs und bringt ihren eigenen,
 * schlichten Rahmen mit.
 *
 * DREI LAGEN, DIE SIE AUSEINANDERHÄLT
 *
 *   Noch kein Konto zu dieser Adresse   → Kennwort wählen, fertig.
 *
 *   Es gibt schon eines, und genau       → ein Tipp verknüpft das Kind mit
 *   damit ist man angemeldet               diesem Konto. Nichts daran ändert
 *                                          sich: Die Erzieherin bleibt
 *                                          Erzieherin und bekommt „Meine
 *                                          Kinder" dazu.
 *
 *   Es gibt schon eines, aber man ist    → erst anmelden, dann den Verweis
 *   nicht (oder anders) angemeldet         noch einmal öffnen. Der Verweis
 *                                          allein beweist nur, dass jemand
 *                                          das Postfach lesen kann.
 *
 * WAS DIE SEITE NICHT ZEIGT
 * Den Namen des Kindes. Bis die Verknüpfung steht, erfährt, wer den Verweis
 * hat, nur, welche Einrichtung einlädt.
 */

interface Einladung {
  einrichtung: string
  email: string
  kontoVorhanden: boolean
  angemeldetAlsDieses: boolean
}

export default function EinladungSeite({ params }: { params: { token: string } }) {
  const [einladung, setEinladung] = useState<Einladung | null>(null)
  const [ladefehler, setLadefehler] = useState('')
  const [laedt, setLaedt] = useState(true)
  const [passwort, setPasswort] = useState('')
  const [nochmal, setNochmal] = useState('')
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)

  useEffect(() => {
    fetch(`/api/eltern/einladung/${params.token}`)
      .then(async r => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error ?? 'Die Einladung konnte nicht geladen werden.')
        setEinladung(d)
      })
      .catch(e => setLadefehler(e.message))
      .finally(() => setLaedt(false))
  }, [params.token])

  const annehmen = async (mitKennwort: boolean) => {
    setFehler('')
    if (mitKennwort && passwort !== nochmal) {
      setFehler('Die beiden Kennwörter stimmen nicht überein.')
      return
    }
    setSendet(true)
    try {
      const r = await fetch(`/api/eltern/einladung/${params.token}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mitKennwort ? { passwort } : {}),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setFehler(d.error ?? 'Das hat nicht geklappt.'); setSendet(false); return }
      // Ein neues Konto ist jetzt angemeldet; ein bestehendes hat ein Kind
      // dazubekommen. In beiden Fällen ist, was der Browser über das Konto
      // weiß, überholt — deshalb ein vollständiges Laden, kein Seitenwechsel.
      try {
        if (d.user) sessionStorage.setItem('dienstplan_user', JSON.stringify(d.user))
        else sessionStorage.removeItem('dienstplan_user')
      } catch { /* ohne Speicher lädt die Seite die Angaben eben neu */ }
      window.location.href = '/eltern'
    } catch {
      setFehler('Keine Verbindung. Bitte noch einmal versuchen.')
      setSendet(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-start sm:items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6" data-eltern="einladung">
        <div className="flex justify-center"><Logo /></div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          {laedt && (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-navy border-t-brand rounded-full animate-spin" />
            </div>
          )}

          {!laedt && ladefehler && (
            <div className="space-y-3" data-eltern="einladung-fehler">
              <p className="font-bold text-navy flex items-center gap-2">
                <AlertCircle size={18} className="text-amber-600" /> Diese Einladung lässt sich nicht öffnen
              </p>
              <p className="text-sm text-gray-600">{ladefehler}</p>
              <p className="text-sm text-gray-600">
                Haben Sie bereits einen Zugang, können Sie sich direkt anmelden.
              </p>
              <a href="/login" className="h-11 rounded-xl border border-gray-200 text-sm font-semibold text-navy flex items-center justify-center gap-2">
                <LogIn size={16} /> Zur Anmeldung
              </a>
            </div>
          )}

          {einladung && (
            <>
              <div>
                <h1 className="text-xl font-bold text-navy">
                  {einladung.einrichtung} lädt Sie ein
                </h1>
                <p className="text-sm text-gray-600 mt-1.5">
                  Mit Ihrem Zugang melden Sie die Ankunft Ihres Kindes, melden es ab und legen
                  fest, wer es abholen darf.
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-navy mb-1.5">Ihre E-Mail-Adresse</p>
                <p className="h-11 px-3.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-600 flex items-center gap-2"
                  data-eltern="einladung-email">
                  <Mail size={14} className="text-gray-400 shrink-0" />
                  <span className="truncate">{einladung.email}</span>
                </p>
              </div>

              {/* ── Noch kein Konto ── */}
              {!einladung.kontoVorhanden && (
                <form className="space-y-3.5" onSubmit={e => { e.preventDefault(); void annehmen(true) }}>
                  <div>
                    <Input label="Kennwort wählen" type="password" name="einladung-passwort" icon={Lock}
                      autoComplete="new-password" value={passwort} onChange={e => setPasswort(e.target.value)} />
                    <PasswordStrength password={passwort} className="mt-2" />
                  </div>
                  <Input label="Kennwort wiederholen" type="password" name="einladung-nochmal" icon={Lock}
                    autoComplete="new-password" value={nochmal} onChange={e => setNochmal(e.target.value)} />
                  {fehler && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="einladung-meldung">
                      {fehler}
                    </p>
                  )}
                  <Button type="submit" className="w-full h-12" disabled={sendet || !passwort || !nochmal}
                    data-eltern="einladung-annehmen">
                    {sendet ? 'Wird eingerichtet …' : 'Zugang einrichten'}
                  </Button>
                </form>
              )}

              {/* ── Es gibt das Konto, und genau damit ist man angemeldet ── */}
              {einladung.kontoVorhanden && einladung.angemeldetAlsDieses && (
                <div className="space-y-3.5">
                  <p className="text-sm text-teal-900 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2.5 flex items-start gap-2">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                    <span>
                      Sie sind mit diesem Konto angemeldet. An Ihrem Konto ändert sich nichts —
                      es bekommt den Bereich &bdquo;Meine Kinder&ldquo; dazu.
                    </span>
                  </p>
                  {fehler && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="einladung-meldung">
                      {fehler}
                    </p>
                  )}
                  <Button className="w-full h-12" disabled={sendet} onClick={() => void annehmen(false)}
                    data-eltern="einladung-verknuepfen">
                    {sendet ? 'Wird verknüpft …' : 'Mit meinem Konto verknüpfen'}
                  </Button>
                </div>
              )}

              {/* ── Es gibt das Konto, aber man ist nicht damit angemeldet ── */}
              {einladung.kontoVorhanden && !einladung.angemeldetAlsDieses && (
                <div className="space-y-3.5" data-eltern="einladung-anmelden">
                  <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
                    Zu dieser Adresse gibt es bereits ein Konto. Bitte melden Sie sich damit
                    an — danach kommen Sie von selbst hierher zurück und verknüpfen Ihr Kind
                    mit diesem Konto.
                  </p>
                  {/* Der Rückweg wird gemerkt: Nach dem Anmelden steht man
                      wieder hier und muss den Verweis nicht noch einmal aus
                      der E-Mail heraussuchen. */}
                  <a href="/login" data-eltern="einladung-zur-anmeldung"
                    onClick={() => {
                      try { sessionStorage.setItem(RUECKWEG_SCHLUESSEL, `/eltern/einladung/${params.token}`) } catch { /* dann eben ohne */ }
                    }}
                    className="h-12 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center justify-center gap-2">
                    <LogIn size={16} /> Zur Anmeldung
                  </a>
                </div>
              )}
            </>
          )}
        </div>

        <p className="text-xs text-gray-400 text-center">
          Haben Sie mit dieser Einrichtung nichts zu tun, schließen Sie diese Seite einfach —
          es entsteht dann kein Zugang.
        </p>
      </div>
    </div>
  )
}
