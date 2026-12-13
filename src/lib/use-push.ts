'use client'

import { useCallback, useEffect, useState } from 'react'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function usePush(employeeId: string | undefined) {
  const [supported, setSupported] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) return
    setSupported(true)
    setPermission(Notification.permission)
    navigator.serviceWorker.register('/sw.js').catch(() => {})
    navigator.serviceWorker.ready.then(reg =>
      reg.pushManager.getSubscription().then(sub => setSubscribed(!!sub)),
    )
  }, [])

  const subscribe = useCallback(async () => {
    if (!supported || !employeeId) return false
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (!vapidKey) return false

    const result = await Notification.requestPermission()
    setPermission(result)
    if (result !== 'granted') return false

    const reg = await navigator.serviceWorker.ready
    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
    })

    const antwort = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId, subscription: subscription.toJSON() }),
    }).catch(() => null)
    /*
     * §404 Nur „aktiviert" sagen, wenn der Server das Gerät angenommen hat. Vorher stand hier kein Blick auf die
     * Antwort: Lehnte der Server ab (seit §404 etwa, weil er den Push-Dienst des Browsers nicht kennt), hieß es
     * trotzdem „Push-Benachrichtigungen aktiviert" — und es kam nie eine an. Die Anmeldung im Browser wird dann
     * zurückgenommen, sonst hielte der Browser sie für eingeschaltet.
     */
    if (!antwort?.ok) {
      await subscription.unsubscribe().catch(() => undefined)
      return false
    }

    setSubscribed(true)
    return true
  }, [supported, employeeId])

  return { supported, permission, subscribed, subscribe }
}
