import webpush from 'web-push'
import { prisma } from './prisma'
import { sendeAnGeraete } from './push-geraet'
import { endpunktPruefen } from './kita/elternpush'

/** §404 So viele Browser kann eine Person zugleich für Mitteilungen angemeldet haben (`/api/push/subscribe`). */
export const BESCHAEFTIGTE_GERAETE_HOECHSTENS = 10

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com'

const configured = Boolean(vapidPublicKey && vapidPrivateKey)
if (configured) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey!, vapidPrivateKey!)
}

export async function sendPushToEmployee(employeeId: string, payload: { title: string; body: string; url?: string }): Promise<void> {
  // §139 Zwei Wege, ein Aufruf. Die App aus dem Store bekommt die Nachricht
  // nativ (APNs/FCM) — die erreicht das Telefon auch, wenn die App zu ist.
  // Der Browser bekommt sie wie bisher. Kein Aufrufer muss das unterscheiden.
  await sendeAnGeraete(employeeId, {
    titel: payload.title, text: payload.body, url: payload.url,
  }).catch(() => 0)

  const gespeichert = await prisma.pushSubscription.findMany({ where: { employeeId } })
  /*
   * §404 (§376) Aufgerufen wird nur die Adresse eines bekannten Push-Dienstes — geprüft ein ZWEITES Mal, hier,
   * unmittelbar vor dem Aufruf. Beim Eintragen gilt die Regel erst seit §404; was vorher in die Tabelle kam
   * (oder auf anderem Weg), ist damit nicht geprüft. Eine Zeile, die die Regel nicht besteht, wird nicht
   * angerufen und entfernt: Sie kann nie wieder etwas empfangen, und stehen bleiben soll sie auch nicht.
   * VOR der Frage, ob der Versand eingerichtet ist — so räumt auch ein Server ohne Schlüssel auf, und eine
   * Prüfung kann es sehen.
   */
  const unzulaessig = gespeichert.filter(sub => !endpunktPruefen(sub.endpoint).ok)
  if (unzulaessig.length > 0) {
    await prisma.pushSubscription.deleteMany({ where: { id: { in: unzulaessig.map(sub => sub.id) } } }).catch(() => {})
    console.warn(`[push] ${unzulaessig.length} Gerät(e) mit einer Adresse außerhalb der bekannten Push-Dienste entfernt und nicht angerufen`)
  }
  const subs = gespeichert.filter(sub => !unzulaessig.includes(sub))
  if (subs.length === 0) return

  if (!configured) {
    console.log(`[push:dev] an ${employeeId} – "${payload.title}": ${payload.body}`)
    return
  }

  await Promise.all(
    subs.map(async sub => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
        )
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number } | undefined)?.statusCode
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {})
        }
      }
    }),
  )
}
