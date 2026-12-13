'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'

/**
 * §318 Statt der Zahlen, wenn sie sich nicht laden ließen: der Grund und ein
 * zweiter Versuch.
 *
 * Eine eigene Komponente, seit es zwei Seiten gibt, die Zahlen zeigen
 * (Nachweise, Personalbedarf): Beide dürfen nach einem gescheiterten Laden
 * nicht einfach die Zahlen von vorher stehen lassen — und beide sollen es
 * auf dieselbe Weise sagen.
 *
 * `name` steht in den Kennungen (`<name>-fehler`, `<name>-nochmal`), damit
 * eine Prüfung weiß, welche Seite gemeint ist.
 */
export function Gescheitert({ text, nochmal, name = 'nachweise' }: {
  text: string; nochmal: () => void; name?: string
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3" data-kita={`${name}-fehler`} role="alert">
      <p className="text-sm text-red-700 flex items-start gap-2">
        <AlertTriangle size={16} className="shrink-0 mt-0.5" /> <span>{text}</span>
      </p>
      <Button variant="secondary" onClick={nochmal} data-kita={`${name}-nochmal`}>
        <RefreshCw size={15} /> Noch einmal versuchen
      </Button>
    </div>
  )
}
