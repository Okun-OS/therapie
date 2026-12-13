import { NextRequest, NextResponse } from 'next/server'
import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { fuerGruppeSichtbar, nachtragPruefen } from '@/lib/kita/vorfall'
import { vorfallErgaenzen, vorfallHolen } from '@/lib/kita/vorfalldaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §394 Einen Eintrag im Verbandbuch ergänzen.
 *
 *   POST /api/kita/vorfaelle/[id]  { text?, elternInformiert?, notausgang? }
 *
 * `text` ist ein Nachtrag („Schwellung ist zurückgegangen"), `elternInformiert:
 * true` hält fest, dass die Eltern Bescheid wissen. Eines von beiden muss
 * dabei sein; beides zusammen geht in EINEM Schritt.
 *
 * NUR DAZU, NIE DARÜBER
 * Der Eintrag selbst bleibt, wie er geschrieben wurde. Und „Eltern
 * informiert" wird einmal festgehalten: Ein zweiter Versuch bekommt 409 —
 * mit ihm zusammen geschickter Text wird dann auch nicht gespeichert.
 *
 * §395 Ein zurückgezogener Eintrag lässt sich nicht mehr ergänzen (409,
 * `zurueckgezogen`). Zurückgezogen wird nebenan: `…/[id]/zurueckziehen`.
 *
 * WER
 * Die Leitung an jedem Eintrag ihrer Häuser. Die Fachkraft an dem, was sie
 * sieht (`fuerGruppeSichtbar`): Einträge ihrer Gruppe von heute, und die
 * noch offenen der letzten Tage. Für sie wird ZUERST der Dienst geprüft und
 * erst dann der Eintrag angefasst; und was sie nicht sieht, ist für sie
 * „nicht gefunden" — nicht „verboten". Sonst ließe sich durchprobieren,
 * welche Einträge es gibt.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const { tag: heute } = jetztImBetrieb()
  const leitung = k.session.role !== 'employee'
  const nichtDa = () => fehler('Eintrag nicht gefunden', 404)

  let eigeneGruppe: string | null = null
  if (!leitung) {
    const z = await gruppenzugang(k, { notausgang: b.notausgang === true, was: 'Das Verbandbuch der Gruppe' })
    if (!z.offen) return z.antwort
    eigeneGruppe = z.unit.id
  }

  const v = await vorfallHolen(k.customerId, params.id)
  if (!v) return nichtDa()
  if (leitung) {
    if (!k.standortIds.includes(v.locationId)) return nichtDa()
  } else if (v.unitId !== eigeneGruppe
    || !fuerGruppeSichtbar({ datum: v.datum, elternInformiert: v.elternInformiertAm !== null, zurueckgezogen: v.zurueckgezogenAm !== null }, heute)) {
    return nichtDa()
  }

  if (b.elternInformiert !== undefined && typeof b.elternInformiert !== 'boolean') {
    return fehler('Ob die Eltern informiert sind, ist Ja oder Nein.')
  }
  let text: string | null = null
  if (b.text !== undefined && b.text !== null) {
    const n = nachtragPruefen(b.text)
    if (!n.ok) return fehler(n.text)
    text = n.text
  }
  if (text === null && b.elternInformiert !== true) {
    return fehler('Nichts zu ergänzen: Es fehlt ein Nachtrag oder die Angabe, dass die Eltern informiert sind.')
  }

  const r = await vorfallErgaenzen({
    customerId: k.customerId, vorfall: { id: v.id, kindId: v.kindId, datum: v.datum },
    text, elternInformiert: b.elternInformiert === true, von: k.session.userId,
  })
  if (!r.ok) {
    if (r.grund === 'weg') return nichtDa()
    // Ob er zurückgezogen ist, wird an EINER Stelle nachgesehen: beim Schreiben, unter der Sperre der Zeile
    // (`vorfallErgaenzen`). Ein Blick davor wäre im nächsten Augenblick überholt.
    if (r.grund === 'zurueckgezogen') {
      return fehler('Dieser Eintrag ist zurückgezogen. Ergänzen lässt er sich nicht mehr.', 409, { grund: 'zurueckgezogen' })
    }
    return fehler('Dass die Eltern informiert sind, ist schon festgehalten.', 409, { grund: 'schon_informiert' })
  }
  return NextResponse.json({ ok: true, nachtragId: r.nachtragId }, { status: 201 })
}
