import { NextRequest, NextResponse } from 'next/server'
import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'
import { listeninhalt, listenstand } from '@/lib/kita/listeninhalt'

export const dynamic = 'force-dynamic'

/**
 * §359 Hat sich an der Liste etwas geändert?
 *
 *   GET /api/kita/gruppe/stand                 Fachkraft: die Gruppe ihres Dienstes
 *   GET /api/kita/gruppe/stand?notausgang=1    … wenn sie die Liste über den Notausgang offen hat
 *   GET /api/kita/gruppe/stand?unitId=…        Leitung: eine Gruppe ihrer Standorte
 *
 * Zurück kommt EIN Wert: das Siegel über den Inhalt der Liste, wie sie in
 * diesem Augenblick wäre (`listenstand`). Kein Kind, keine Zahl, keine
 * Uhrzeit. Die offene Liste vergleicht ihn mit dem Stand, den sie selbst
 * bekommen hat, und lädt nur neu, wenn er ein anderer ist (`listenstand.ts`).
 *
 * DIESELBE TÜR WIE DIE LISTE
 * Wer die Liste nicht bekäme, bekommt auch ihren Stand nicht — mit derselben
 * Absage und demselben Grund (`gruppenzugang`). Daran hängt mehr als
 * Ordnung: Die Absage ist es, an der ein offener Bildschirm merkt, dass der
 * Dienst vorbei ist, und sich schließt.
 *
 * WAS HIER NICHT GESCHIEHT
 *   - Kein Eintrag im Zugriffsprotokoll. Es wurde nichts geöffnet; dafür
 *     gibt es die Abfrage. Lädt die Liste daraufhin neu, steht DAS dort.
 *   - Kein Lauf „nicht erschienen" (§307). Der hängt am Öffnen der Liste und
 *     schreibt den Eltern — eine Abfrage, die nichts öffnet, löst auch nichts
 *     aus. Wird ein Kind fällig, ändert sich der Stand; die Liste lädt neu,
 *     und DORT läuft er.
 *   - Am Gruppengerät: keine Verlängerung des Entsperrens, auch wenn die
 *     Anfrage sich nicht als still ausgibt (`GERAETEWEGE`, `still`). Sonst
 *     hielte ein Tablet, auf dem die Liste nur daliegt, sich selbst offen.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const { searchParams } = new URL(req.url)
  const z = await gruppenzugang(k, {
    unitId: searchParams.get('unitId'),
    notausgang: searchParams.get('notausgang') === '1',
  })
  if (!z.offen) return z.antwort

  const { inhalt } = await listeninhalt(k, z)
  return NextResponse.json({ stand: listenstand(inhalt) })
}
