// §345 / §355 Dialoge am laufenden Programm: wo sie aufgehen, und was die Taste Escape tut.
//
//     node --env-file=.env pruefungen/browser/dialoge.mjs
//
// WAS HIER GEPRÜFT WIRD
//   • §345 Ein Dialog, der „am Fenster" hängen soll (`position: fixed`), hängt am Fenster — auch auf einer langen
//     Seite, auch nach dem Rollen. Bis §399 hing er an der SEITE: Die Einblendung des Seiteninhalts ließ ein
//     `transform` zurück, und das macht ein Element zum Bezugsrahmen für alles Feste darin. Gemessen wird mit
//     einem eigenen Kasten im Inhalt der Seite — der Fehler saß im gemeinsamen Rahmen, nicht in einem Dialog.
//   • §355 Eine Maske schließt mit Escape; der Fokus liegt, solange sie offen ist, IN ihr und geht danach dorthin
//     zurück, wo er war.
//
// WAS HIER NICHT GEPRÜFT WIRD
// Die Nachfrage vor dem Löschen (`ConfirmDialog`): Sie am laufenden Programm zu öffnen, hieße etwas anzulegen, das
// sich löschen lässt. Dass sie ein Dialog ist, auf „Abbrechen" steht und mit Escape schließt, hält
// `src/lib/__tests__/dialoge.test.ts` am Quelltext fest.
//
// Kein eigener Zustand: Es wird nichts gespeichert. Angemeldet ist die Leitung der Kita-Demo.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { BASIS, pruefer, login } from '../helfer.mjs'

const { check, bilanz } = pruefer()
const BILDER = process.env.KITA_BILDER

const sitzung = await login('leitung@kita-regenbogen.de')
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 700 }, locale: 'de-DE', serviceWorkers: 'block' })
await ctx.addInitScript(() => {
  try {
    localStorage.setItem('okun_whats_new_v2_location_model', '1')
    for (const rolle of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${rolle}`, '1')
  } catch { /* kein Speicher in diesem Dokument */ }
})
await ctx.addCookies(sitzung.split('; ').map(k => ({ name: k.slice(0, k.indexOf('=')), value: k.slice(k.indexOf('=') + 1), url: BASIS })))
const seite = await ctx.newPage()
const fehler = []
seite.on('pageerror', e => fehler.push(String(e).slice(0, 160)))

async function oeffne(pfad) {
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
    if (await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 20000 }).then(() => true, () => false)) return
  }
}

console.log('=== §345 Was am Fenster hängen soll, hängt am Fenster ===')
await oeffne('/admin/kita')
await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 60000 })
// Die Einblendung dauert 0,22 Sekunden — danach darf nichts von ihr übrig sein.
await seite.waitForTimeout(800)
const rahmen = await seite.evaluate(() => {
  const main = document.querySelector('main')
  // Die Seite künstlich lang machen und ans Ende rollen: Der Fehler zeigte sich nur dort.
  const lang = document.createElement('div')
  lang.style.height = '3000px'
  main.appendChild(lang)
  window.scrollTo(0, 2500)
  const kasten = document.createElement('div')
  kasten.style.cssText = 'position:fixed;inset:0;pointer-events:none'
  main.appendChild(kasten)
  const r = kasten.getBoundingClientRect()
  const ergebnis = {
    transform: getComputedStyle(main).transform, gerollt: Math.round(window.scrollY),
    kasten: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    fenster: [window.innerWidth, window.innerHeight],
  }
  kasten.remove(); lang.remove(); window.scrollTo(0, 0)
  return ergebnis
})
check('Am Inhalt der Seite bleibt nach dem Einblenden kein transform zurück', rahmen.transform === 'none', rahmen.transform)
check('Ein fester Kasten im Inhalt deckt genau das FENSTER — auch 2500 Punkte weit unten auf einer langen Seite',
  rahmen.gerollt >= 2000 && rahmen.kasten[0] === 0 && rahmen.kasten[1] === 0 && rahmen.kasten[3] === rahmen.fenster[1]
  && Math.abs(rahmen.kasten[2] - rahmen.fenster[0]) <= 20, JSON.stringify(rahmen))

console.log('\n=== §355 Eine Maske: Escape, und wo der Fokus liegt ===')
await seite.locator('[data-kita-reiter="kinder"]').click()
const knopf = seite.locator('[data-kita="kind-neu"]')
await knopf.waitFor({ timeout: 30000 })
await knopf.focus()
await seite.keyboard.press('Enter')
const maske = seite.locator('[role="dialog"][aria-modal="true"]')
const offen = await maske.waitFor({ timeout: 10000 }).then(() => true, () => false)
check('Die Maske „Kind aufnehmen" geht auf — als Dialog, mit Namen', offen && await maske.getAttribute('aria-label') === 'Kind aufnehmen')
const fokusInnen = await seite.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
check('Der Fokus liegt IN der Maske — nicht auf dem Knopf dahinter', fokusInnen,
  await seite.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('data-kita') ?? ''}`))
const lage = await maske.boundingBox()
check('Sie steht ganz im Fenster', !!lage && lage.y >= 0 && lage.y + lage.height <= 700 + 1, JSON.stringify(lage))
// Erst wenn die Maske fertig eingeblendet ist — sonst zeigt das Bild sie halb durchsichtig.
await seite.waitForTimeout(700)
if (BILDER) await seite.screenshot({ path: `${BILDER}/1-maske.png` }).catch(() => {})
await seite.keyboard.press('Escape')
const zu = await maske.waitFor({ state: 'detached', timeout: 5000 }).then(() => true, () => false)
check('Escape schließt sie', zu)
check('Und der Fokus steht wieder auf dem Knopf, der sie geöffnet hat',
  await seite.evaluate(() => document.activeElement?.getAttribute('data-kita')) === 'kind-neu',
  await seite.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('data-kita') ?? ''}`))
// GEGENPROBE: Ohne offene Maske tut Escape nichts Sichtbares — die Seite steht noch da.
await seite.keyboard.press('Escape')
check('GEGENPROBE: Ohne offene Maske lässt Escape die Seite, wie sie ist', await knopf.isVisible() && await maske.count() === 0)

check('Keine Seite hat einen Fehler geworfen', fehler.length === 0, fehler.join(' · '))

const fails = bilanz()
await browser.close()
process.exit(fails ? 1 : 0)
