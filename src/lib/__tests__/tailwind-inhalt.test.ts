/**
 * §354 Wächter: Jede Datei, die Klassen an ein Element schreibt, liegt in einem Ordner, den Tailwind liest.
 *
 * WARUM ES IHN GIBT
 * Tailwind schreibt nur die Klassen ins Stylesheet, die es in den Dateien aus `content` findet. Die Meldung nach
 * dem Speichern liegt in `src/lib/toast-context.tsx` — und `src/lib` stand nicht in `content`. Was nur dort an
 * Klassen stand (`top-4`, `pointer-events-auto`), gab es im Stylesheet nicht: Die Meldung stand ein halbes Jahr
 * lang am Ende der Seite statt oben rechts, im ganzen Programm, und niemand hat es gemerkt, weil nichts rot wird,
 * wenn eine Klasse fehlt.
 *
 * WAS ER NICHT KANN
 * Er sieht Ordner und Dateiendungen, nicht das fertige Stylesheet. Dass die Meldung wirklich oben rechts steht
 * und zu sehen ist, misst `pruefungen/browser/kita-elternpost.mjs` im Browser.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import config from '../../../tailwind.config'

const WURZEL = join(__dirname, '..', '..', '..')

/** Ein Eintrag aus `content`, zerlegt in Ordner und Endungen — oder null, wenn er anders gebaut ist. */
function zerlegt(eintrag: string): { ordner: string; endungen: string[] } | null {
  const m = /^\.\/(.+)\/\*\*\/\*\.\{([a-z,]+)\}$/.exec(eintrag)
  return m ? { ordner: `${m[1]}/`, endungen: m[2]!.split(',') } : null
}

function alleDateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap(name => {
    const pfad = join(ordner, name)
    return statSync(pfad).isDirectory() ? alleDateien(pfad) : [pfad]
  })
}

/** Dateien unter `src`, die Klassen an ein Element schreiben und von KEINEM Eintrag erfasst sind. */
function ungedeckt(content: string[]): string[] {
  const erfasst = content.map(zerlegt).filter((e): e is NonNullable<ReturnType<typeof zerlegt>> => e !== null)
  return alleDateien(join(WURZEL, 'src'))
    .map(p => relative(WURZEL, p).split(sep).join('/'))
    .filter(p => /\.(js|jsx|ts|tsx|mdx)$/.test(p) && !p.includes('/__tests__/'))
    .filter(p => /\bclassName\s*=/.test(readFileSync(join(WURZEL, p), 'utf8')))
    .filter(p => !erfasst.some(e => p.startsWith(e.ordner) && e.endungen.includes(p.split('.').pop()!)))
}

describe('Tailwind liest jeden Ordner, in dem Klassen stehen', () => {
  const content = config.content as string[]

  it('jeder Eintrag in `content` ist so gebaut, dass dieser Wächter ihn versteht', () => {
    // Sonst gälte ein Ordner als „nicht erfasst", den Tailwind sehr wohl liest — oder umgekehrt.
    expect(content.length).toBeGreaterThan(0)
    expect(content.filter(e => zerlegt(e) === null)).toEqual([])
  })

  it('keine Datei mit `className=` liegt außerhalb der Ordner, die Tailwind liest', () => {
    expect(ungedeckt(content)).toEqual([])
  })

  it('GEGENPROBE: ohne `src/lib` fiele die Meldung nach dem Speichern heraus — so stand es bis §354', () => {
    const ohneLib = content.filter(e => !e.startsWith('./src/lib/'))
    expect(ohneLib.length).toBe(content.length - 1)
    expect(ungedeckt(ohneLib)).toContain('src/lib/toast-context.tsx')
  })

  it('GEGENPROBE: eine Endung, die fehlt, fällt genauso auf', () => {
    const ohneTsx = content.map(e => e.replace(',tsx', ''))
    expect(ungedeckt(ohneTsx)).toContain('src/lib/toast-context.tsx')
    expect(ungedeckt(ohneTsx).length).toBeGreaterThan(10)
  })
})
