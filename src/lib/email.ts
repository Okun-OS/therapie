import { Resend } from 'resend'
import { kanonischeBasis } from './kanonische-basis'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

// §238 Jeder Link in jeder E-Mail — Einladung, Passwort zurücksetzen —
// hing an `APP_URL`, und die trug am laufenden System den von Railway
// erzeugten Namen. Siehe `kanonische-basis.ts`.
const APP_ORIGIN = kanonischeBasis()

export interface SendEmailOptions {
  ctaLabel?: string
  ctaUrl?: string
  /**
   * §200 Eine Ablehnung des Versanddienstes als Fehler melden.
   *
   * Resend (6.x) WIRFT nicht, wenn es eine Mail ablehnt — es gibt `{ error }`
   * zurück. Bisher wurde das nicht angesehen: Eine abgelehnte Einladung
   * meldete „versendet". Für Einladungen ist das eingeschaltet, denn dort
   * entscheidet die Rückmeldung, ob die Leitung es noch einmal versucht.
   * Für alle anderen Wege (noch) nicht — einige von ihnen stehen mitten in
   * einem Ablauf ohne Auffangnetz, und ein Wurf dort wäre ein eigener Umbau.
   */
  ablehnungMelden?: boolean
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function renderEmailHtml(text: string, options: SendEmailOptions): string {
  const paragraphs = text
    .split('\n\n')
    .map(p => `<p style="margin:0 0 16px;color:#1A1D1F;font-size:15px;line-height:1.6;">${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
    .join('')

  const cta = options.ctaUrl
    ? `<a href="${options.ctaUrl}" style="display:inline-block;margin:8px 0 8px;padding:12px 28px;background:#26C6C6;color:#1A1D1F;font-weight:700;font-size:14px;border-radius:10px;text-decoration:none;">${escapeHtml(options.ctaLabel ?? 'Öffnen')}</a>`
    : ''

  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#E8ECEF;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="480" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 3px rgba(26,29,31,0.08);max-width:100%;">
            <tr>
              <td style="background:#1A1D1F;padding:28px 32px;">
                <!--
                  §180 Das echte Logo, nicht nachgebauter Text.

                  Hier stand die Wortmarke als HTML — in der Schrift, die das
                  Mailprogramm gerade zur Hand hatte, mit eigener Sperrung und
                  eigener Strichstärke. In einer E-Mail ist das besonders
                  heikel: kein Mailprogramm lädt Webschriften, „OKUN Workforce"
                  kam also bei jedem Empfänger anders an.

                  Die Negativfassung liegt als Bild vor, weil der Kopf dunkel
                  ist. Das alt-Attribut trägt den Namen, falls Bilder
                  blockiert sind —
                  dann steht dort wenigstens „OKUN Workforce" statt nichts.
                -->
                <img
                  src="${APP_ORIGIN}/brand/logo-horizontal-negativ.png"
                  width="170" height="60" alt="OKUN Workforce"
                  style="display:block;width:170px;height:60px;border:0;" />
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${paragraphs}
                ${cta}
              </td>
            </tr>
            <tr>
              <td style="background:#E8ECEF;padding:16px 32px;color:#565D61;font-size:12px;">
                © ${new Date().getFullYear()} OKUN Workforce
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

export async function sendEmail(to: string, subject: string, text: string, options: SendEmailOptions = {}): Promise<void> {
  /*
   * §183 An eine Platzhalteradresse wird nichts geschickt.
   *
   * Beim Einrichten legt OKUN die Belegschaft an, bevor es die Adressen gibt.
   * Bis der Betrieb die echte Adresse einträgt, steht dort eine auf `.invalid`
   * — eine Endung, die es im Internet nicht gibt. Jeder Zustellversuch wäre
   * ein harter Fehlschlag beim Versanddienst, und davon braucht niemand
   * achtzehn pro Dienstplanveröffentlichung.
   *
   * Hier und nicht nur beim Einladen, weil auch Benachrichtigungen,
   * Lohnabrechnungen und Erinnerungen diesen Weg nehmen.
   */
  if (to.endsWith('.noch-ohne-adresse.invalid')) {
    console.log(`[email] übersprungen: ${to} hat noch keine echte Adresse – "${subject}"`)
    return
  }
  if (!resend) {
    console.log(`[email:dev] an ${to} – "${subject}"\n${text}${options.ctaUrl ? `\n${options.ctaUrl}` : ''}`)
    return
  }
  const ergebnis = await resend.emails.send({
    from: process.env.EMAIL_FROM || 'OKUN Workforce <onboarding@resend.dev>',
    to,
    subject,
    text,
    html: renderEmailHtml(text, options),
  })
  if (ergebnis?.error) {
    console.error(`[email] abgelehnt: ${to} – "${subject}": ${ergebnis.error.message}`)
    if (options.ablehnungMelden) {
      throw new Error(`Der Versanddienst hat die E-Mail abgelehnt: ${ergebnis.error.message}`)
    }
  }
}

// ─── §354 Dieselbe Nachricht an viele ───────────────────────────────────────

export interface Sammelpost {
  to: string
  subject: string
  text: string
  options?: SendEmailOptions
}

/** So viele E-Mails nimmt der Versanddienst in EINEM Aufruf an. */
export const STAPEL_HOECHSTENS = 100

/** Eine Liste in Stücke von höchstens `groesse` — das letzte ist das kürzere. */
export function inStapeln<T>(liste: T[], groesse: number): T[][] {
  const stapel: T[][] = []
  for (let i = 0; i < liste.length; i += groesse) stapel.push(liste.slice(i, i + groesse))
  return stapel
}

/**
 * Viele E-Mails auf einmal — für die Nachricht an die Eltern eines Hauses.
 *
 * WARUM NICHT EINFACH `sendEmail` IN EINER SCHLEIFE: Der Versanddienst lässt
 * nur wenige Aufrufe je Sekunde zu. Sechzig Aufrufe nebeneinander bekämen
 * zum größten Teil die Antwort „zu viele Anfragen", und `sendEmail` schreibt
 * das nur ins Protokoll — die Leitung läse „verschickt", und die halbe Kita
 * wüsste von nichts. Der Dienst hat dafür einen eigenen Aufruf, der bis zu
 * hundert E-Mails in einem Stück annimmt; ihn nimmt diese Funktion.
 *
 * ZURÜCK KOMMT, WIE VIELE DER DIENST ANGENOMMEN HAT — nicht, wie viele
 * angekommen sind (das erfährt hier niemand). Eine Adresse, die der Dienst
 * ablehnt, hält die anderen nicht auf (`permissive`); ein Stapel, der ganz
 * scheitert, zählt mit null, und die nächsten gehen trotzdem hinaus. Die
 * Funktion wirft nicht: Was gespeichert ist, bleibt gespeichert, und der
 * Aufrufer sagt der Leitung, wie viele es waren.
 *
 * Ohne Schlüssel (Entwicklung, Prüfungen) steht jede Nachricht im Protokoll
 * und zählt als angenommen — wie bei `sendEmail`.
 */
export async function sendEmails(liste: Sammelpost[]): Promise<number> {
  const echte = liste.filter(n => !n.to.endsWith('.noch-ohne-adresse.invalid'))
  if (echte.length === 0) return 0
  if (!resend) {
    for (const n of echte) {
      console.log(`[email:dev] an ${n.to} – "${n.subject}"\n${n.text}${n.options?.ctaUrl ? `\n${n.options.ctaUrl}` : ''}`)
    }
    return echte.length
  }
  const from = process.env.EMAIL_FROM || 'OKUN Workforce <onboarding@resend.dev>'
  let angenommen = 0
  for (const stapel of inStapeln(echte, STAPEL_HOECHSTENS)) {
    try {
      const ergebnis = await resend.batch.send(
        stapel.map(n => ({
          from, to: n.to, subject: n.subject, text: n.text, html: renderEmailHtml(n.text, n.options ?? {}),
        })),
        { batchValidation: 'permissive' },
      )
      if (ergebnis.error) {
        console.error(`[email] Stapel abgelehnt (${stapel.length} E-Mails): ${ergebnis.error.message}`)
        continue
      }
      angenommen += ergebnis.data?.data?.length ?? 0
      // Ohne Adresse im Protokoll: Die Zeile im Stapel genügt, um nachzusehen.
      for (const f of ergebnis.data?.errors ?? []) {
        console.error(`[email] abgelehnt (Stapel, Zeile ${f.index}): ${f.message}`)
      }
    } catch (err) {
      console.error(`[email] Stapel gescheitert (${stapel.length} E-Mails):`, err instanceof Error ? err.message : err)
    }
  }
  return angenommen
}
