import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * §345 / §355 Wächter an den gemeinsamen Bausteinen für Dialoge und Meldungen.
 *
 * WARUM AM QUELLTEXT
 * Diese Bausteine sitzen unter jeder Maske und jeder Löschfrage im Programm. Was hier feststeht, hält
 * `pruefungen/browser/dialoge.mjs` am laufenden Programm fest (Escape, Fokus, der Bezugsrahmen) — aber die
 * Browser-Prüfungen laufen nicht bei jedem Einchecken. Diese Datei läuft immer, und sie sagt bei jeder Zeile,
 * welcher Fehler dahintersteht.
 */
const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const hoehe = (text: string, muster: RegExp) => Number(text.match(muster)?.[1] ?? NaN)

describe('§345 Die Einblendung der Seite lässt nichts zurück', () => {
  const css = quelle('src/app/globals.css')
  const regel = css.match(/\.page-in\s*\{([^}]*)\}/)?.[1] ?? ''
  const schluss = css.match(/@keyframes page-in\s*\{[\s\S]*?to\s*\{([^}]*)\}/)?.[1] ?? ''

  it('sie endet ohne transform — eines, das nichts verschiebt, machte den Inhalt zum Bezugsrahmen jedes Dialogs', () => {
    expect(regel).toContain('animation: page-in')
    expect(schluss).toMatch(/transform:\s*none/)
    expect(schluss).not.toMatch(/translate/)
  })

  it('und sie hält ihren letzten Zustand nicht fest (`forwards`)', () => {
    expect(regel).not.toMatch(/forwards|both/)
  })
})

describe('§355 Masken und Nachfragen sind Dialoge — für die Tastatur und für Vorleseprogramme', () => {
  const modal = quelle('src/components/ui/Modal.tsx')
  const nachfrage = quelle('src/components/ui/ConfirmDialog.tsx')
  const stapel = quelle('src/components/ui/dialogstapel.ts')

  it('beide führen Buch über offene Dialoge: Escape schließt den OBERSTEN', () => {
    expect(modal).toContain('useDialog(mounted && open, schliesstAmRand ? onClose : null, dialog)')
    expect(nachfrage).toContain('useDialog(mounted && open, onClose, abbrechen)')
    expect(stapel).toContain("if (e.key !== 'Escape' || stapel[stapel.length - 1] !== ich) return")
  })

  it('eine Maske, die ein Klick daneben nicht schließt, schließt auch Escape nicht — sie liegt trotzdem auf dem Stapel', () => {
    // `null` als Handgriff, aber angemeldet: Sonst schlösse die Taste den Dialog DARUNTER.
    expect(stapel).toContain('zu.current?.()')
    expect(stapel).toContain('stapel.push(ich)')
  })

  it('die Nachfrage vor dem Löschen trägt role="alertdialog", aria-modal, Titel und Text — und der Fokus steht auf „Abbrechen"', () => {
    expect(nachfrage).toContain('role="alertdialog"')
    expect(nachfrage).toContain('aria-modal="true"')
    expect(nachfrage).toContain('aria-labelledby={`${kennung}-titel`}')
    expect(nachfrage).toContain('aria-describedby={`${kennung}-text`}')
    expect(nachfrage).toMatch(/ref=\{abbrechen\}\s*\n\s*onClick=\{onClose\}/)
  })

  it('beim Schließen geht der Fokus dorthin zurück, wo er war', () => {
    expect(stapel).toContain('if (vorher && document.contains(vorher)) vorher.focus({ preventScroll: true })')
  })
})

describe('§355 Meldungen liegen ÜBER den Masken', () => {
  const meldung = hoehe(quelle('src/lib/toast-context.tsx'), /sm:left-auto z-\[(\d+)\]/)
  const maske = hoehe(quelle('src/components/ui/Modal.tsx'), /zIndex: (\d+)/)
  const nachfrage = hoehe(quelle('src/components/ui/ConfirmDialog.tsx'), /zIndex: (\d+)/)
  const bild = hoehe(quelle('src/components/ui/Bildschau.tsx'), /fixed inset-0 z-\[(\d+)\]/)

  it('die Höhen sind überhaupt gefunden (sonst verglich diese Datei nichts)', () => {
    for (const h of [meldung, maske, nachfrage, bild]) expect(Number.isFinite(h)).toBe(true)
  })

  it('höher als Maske, Nachfrage und Bildansicht — bei gleicher Höhe läge die später geöffnete Maske darüber', () => {
    expect(meldung).toBeGreaterThan(maske)
    expect(meldung).toBeGreaterThan(nachfrage)
    expect(meldung).toBeGreaterThan(bild)
  })

  it('ein Fehler wird sofort angesagt, alles andere, wenn es so weit ist', () => {
    expect(quelle('src/lib/toast-context.tsx')).toContain("role={toast.type === 'error' ? 'alert' : 'status'}")
  })

  /*
   * §404 Die Kehrseite von „über den Masken": Eine Meldung kann das Kreuz einer Maske zudecken (§403). Am
   * laufenden Programm hält es `pruefungen/browser/kita-heimweg.mjs` fest — mit zwei Meldungen über der Akte.
   */
  it('§404 ein Klick irgendwo auf die Meldung nimmt sie weg — sie deckt sonst zu, was darunter liegt', () => {
    const q = quelle('src/lib/toast-context.tsx')
    const meldungsTeil = q.slice(q.indexOf('data-meldung={toast.type}'), q.indexOf('<Icon size={18}'))
    expect(meldungsTeil).toContain('removeToast(toast.id)')
    expect(meldungsTeil).toContain('onClick={e => {')
  })

  it('§404 wer in der Meldung Text markiert hat, behält sie', () => {
    expect(quelle('src/lib/toast-context.tsx')).toContain('if (auswahl && !auswahl.isCollapsed && e.currentTarget.contains(auswahl.anchorNode)) return')
  })
})

describe('§399 Die untere Leiste: Nur eine MAUS blendet sie von selbst ein', () => {
  const leiste = quelle('src/components/nav/FloatingDock.tsx')

  it('gefragt wird, WAS sich bewegt hat — ein Tipp schickt auch ein „mousemove" hinterher und klappte die Leiste gleich wieder zu', () => {
    expect(leiste).toContain("document.addEventListener('pointermove', handler)")
    expect(leiste).toContain("if (e.pointerType !== 'mouse') return")
    expect(leiste).not.toContain("addEventListener('mousemove', handler)")
  })
})
