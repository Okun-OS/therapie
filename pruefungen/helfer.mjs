/**
 * §123 Gemeinsame Helfer für die Nachweise gegen das laufende System.
 *
 * Diese Prüfungen sprechen über dieselben Schnittstellen wie der Browser —
 * mit echter Anmeldung, echter Datenbank und mehreren Mandanten. Nur so fällt
 * auf, wenn eine fremde Leitung an fremde Daten kommt.
 */
export const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'

/**
 * §328 Für Gegenproben: Mit `PRUEF_SOFORT_ENDEN=1` endet eine Prüfung beim ERSTEN roten Check — wie die
 * Browser-Prüfungen es seit der Tür tun (`browser/kita-tuer.mjs`).
 *
 * Eine Gegenprobe fragt nur, OB die Prüfung den eingebauten Fehler bemerkt. Den Rest des Laufs abzuwarten,
 * kostet bei hundert Gegenproben über eine Stunde — und in der Stunde läuft die Uhr über Mitternacht, oder der
 * Server an seine Grenze. Der Abbruch WIRFT: Eine Prüfung, die bei einem Abbruch aufräumt (ihr eigener Weg für
 * `uncaughtException`), räumt auch hier auf. Ohne den Schalter ändert sich nichts.
 */
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'

export function pruefer() {
  const checks = []
  const check = (label, ok, extra = '') => {
    checks.push([label, ok])
    console.log(`  ${ok ? '✓ PASS' : '✗ FAIL'}  ${label}${extra ? `\n           ${extra}` : ''}`)
    if (!ok && SOFORT_ENDEN) throw new Error(`Beim ersten roten Check beendet: ${label}`)
  }
  const bilanz = () => {
    const fails = checks.filter(([, ok]) => !ok).length
    console.log(`\n${checks.length - fails}/${checks.length} Checks bestanden`)
    return fails
  }
  return { check, bilanz, checks }
}

export async function login(email, passwort = 'Test1234!') {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: passwort }),
  })
  if (!r.ok) throw new Error(`Login ${email} fehlgeschlagen: HTTP ${r.status}`)
  return r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
}

/**
 * §201 Die Lohndaten freischalten und den Keks an die Sitzung hängen.
 *
 * Ein Beschäftigter kommt an seine Lohnabrechnung, seine Bescheinigung und
 * seine Auskunft nach Art.15 erst, nachdem er sein Passwort noch einmal
 * bestätigt hat — eine Sitzung hält dreißig Tage, ein Tablet im Dienstzimmer
 * wechselt öfter die Hand. Prüfungen, die diese Daten holen, brauchen den Keks
 * also auch; und wo eine Prüfung ihn NICHT nimmt, prüft sie damit die Sperre.
 */
export async function mitSiegel(cookie, passwort = 'Test1234!') {
  const r = await fetch(`${BASIS}/api/auth/lohnsiegel`, {
    method: 'POST',
    headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ passwort }),
  })
  if (!r.ok) throw new Error(`Lohnsiegel fehlgeschlagen: HTTP ${r.status}`)
  const keks = r.headers.getSetCookie()
    .map(c => c.split(';')[0])
    .find(c => c.startsWith('okun_lohnsiegel='))
  return keks ? `${cookie}; ${keks}` : cookie
}

export const hole = async (cookie, pfad) => {
  const r = await fetch(`${BASIS}${pfad}`, { headers: { cookie } })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}

export const sende = async (cookie, pfad, methode, daten) => {
  const r = await fetch(`${BASIS}${pfad}`, {
    method: methode,
    // §177 `cookie: null` waere ein Fehler in fetch. Eine Route ohne
    // Anmeldung (das Kontaktformular) wird aber genau so aufgerufen — mit
    // `sende(null, ...)`, damit im Nachweis sichtbar bleibt, dass hier
    // absichtlich niemand angemeldet ist.
    headers: { ...(cookie ? { cookie } : {}), 'Content-Type': 'application/json' },
    body: daten === undefined ? undefined : JSON.stringify(daten),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}

/**
 * §123 Ausgangszustand für eine Lohn-Prüfung herstellen.
 *
 * Prüfungen, die nur einzeln bestehen, sind kein Sicherheitsnetz. Beim ersten
 * Lauf aller Nachweise hintereinander sind drei von zwölf fehlgeschlagen —
 * nicht weil das Programm falsch war, sondern weil sie sich gegenseitig
 * Zustand hinterlassen haben.
 *
 * Die Reihenfolge ist wichtig: erst die Abrechnungen auf Entwurf, denn ein
 * freigegebener Monat lässt weder Einmalzahlungen löschen noch neu rechnen.
 */
export async function zuruecksetzen(cookie, monate) {
  for (const [jahr, monat] of monate) {
    // 1. Abrechnungen auf Entwurf — sonst ist alles Weitere gesperrt
    const eintraege = (await hole(cookie, `/api/payroll?year=${jahr}&month=${monat}`)).body.entries ?? []
    for (const e of eintraege) {
      if (e.status !== 'draft') {
        await sende(cookie, '/api/payroll', 'PATCH', { id: e.id, status: 'draft', notes: '' })
      }
    }

    // 2. Einmalzahlungen löschen
    const zahlungen = (await hole(cookie, `/api/payroll/einmalzahlung?jahr=${jahr}&monat=${monat}`))
      .body.zahlungen ?? []
    for (const z of zahlungen) {
      await fetch(`${BASIS}/api/payroll/einmalzahlung?id=${z.id}`, {
        method: 'DELETE', headers: { cookie },
      })
    }

    // 3. Offene Korrekturen verwerfen
    const korrekturen = (await hole(cookie, `/api/payroll/aufrollen?jahr=${jahr}&monat=${monat}`))
      .body.korrekturen ?? []
    for (const k of korrekturen.filter(x => x.status === 'offen')) {
      await sende(cookie, '/api/payroll/aufrollen', 'PATCH', { id: k.id, status: 'verworfen' })
    }
  }
}

/** Die Monate, die eine Lohn-Prüfung anfassen kann: Vor-, aktueller und Folgemonat. */
export function pruefMonate(jahr, monat) {
  const vor = monat === 1 ? [jahr - 1, 12] : [jahr, monat - 1]
  const folge = monat === 12 ? [jahr + 1, 1] : [jahr, monat + 1]
  return [vor, [jahr, monat], folge]
}

/** Eindeutige Test-E-Mail, damit Wiederholungen nicht kollidieren. */
export const testMail = (praefix) =>
  `${praefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@pruefung.test`

/**
 * §134 Eine eigene Person für eine Lohn-Prüfung.
 *
 * Die Lohn-Prüfungen rechnen mit einem festen Monatsgehalt und prüfen den
 * Cent-Betrag dahinter. Nimmt man dafür jemanden aus den Testdaten, rechnet
 * dessen Zeiterfassung mit — und daraus entstehen Zuschläge, die sich mit
 * jedem Tag ändern, der vergeht. Am 11.09. waren es null Euro, am 12.09.
 * plötzlich 17,93 €, und fünf Prüfungen schlugen fehl, ohne dass sich am
 * Programm etwas geändert hatte.
 *
 * Eine frisch angelegte Person hat keine Zeiterfassung. Damit ist das Brutto
 * genau das vereinbarte Gehalt, und die Prüfung misst wieder das Programm
 * statt den Kalender.
 */
export async function lohnPerson(cookie, locationId, name = 'Lohnpruefung Nachweis') {
  const angelegt = await sende(cookie, '/api/employees', 'POST', {
    name, email: testMail('lohn'), position: 'Pflegefachkraft',
    weeklyHours: 39, workDaysPerWeek: 5, locationId,
  })
  const id = angelegt.body.employee?.id
  if (!id) throw new Error(`Testperson konnte nicht angelegt werden: ${angelegt.body.error}`)
  return id
}

/**
 * §136 Den Monat abschließen und freigeben — wie es die Standortleitung tut.
 *
 * Seit der Lohnlauf einen freigegebenen Monatsabschluss verlangt, gehört dieser
 * Schritt zu jeder Lohn-Prüfung, die mit erfassten Zeiten rechnet. Genau so
 * läuft es im Betrieb auch: erst die Zeiten abnehmen, dann das Geld.
 */
export async function monatFreigeben(cookie, employeeId, jahr, monat, name) {
  const angelegt = await sende(cookie, '/api/monthly-closings/get-or-create', 'POST', {
    employeeId, year: jahr, month: monat,
    employeeInfo: name ? { employeeName: name } : undefined,
  })
  const id = angelegt.body.closing?.id
  if (!id) return { ok: false, fehler: angelegt.body.error ?? 'Abschluss nicht angelegt' }

  // Schon freigegeben: nichts zu tun. Ein zweiter Lauf derselben Pruefung darf
  // daran nicht scheitern — eine Freigabe laesst sich nicht zweimal erteilen.
  if (angelegt.body.closing?.status === 'freigegeben') {
    return { ok: true, id, status: 200, schonFrei: true }
  }

  const frei = await sende(cookie, '/api/time-tracking/release-closing', 'POST', {
    closingId: id, releasedBy: 'Prüfung',
  })
  return { ok: frei.status === 200, id, status: frei.status, body: frei.body }
}

/**
 * Warten, bis der tägliche Lauf der Kita-Edition für heute durch ist.
 *
 * Der Lauf hängt am ersten Aufruf der Übersicht an einem Tag und läuft dann
 * IM HINTERGRUND (§300). Eine Prüfung, die danach gleich Kinder anlegt, deren
 * Betreuung schon geendet hat, läuft mit ihm um die Wette: Findet er so ein
 * Kind, bevor sein erster Aufenthalt angelegt ist, räumt er es weg — „nichts
 * Namentliches mehr aufzubewahren" —, und der Aufenthalt, der gleich darauf
 * entsteht, gehört zu niemandem mehr. Er übersteht dann jedes Aufräumen, das
 * über das Kind sucht, und zählt in jedem späteren Lauf mit.
 *
 * So geschehen am 08.12.2026: `ag-kita-rueckblick` hatte den Vermerk des
 * Laufs am Ende zurückgestellt, und in `ad-kita-nachweise` kam der Lauf
 * deshalb mitten in die Einrichtung. Seither stellt keine Prüfung den Vermerk
 * zurück, und wer alte Kinder anlegt, wartet vorher hier.
 *
 * Aufzurufen NACH dem ersten Aufruf von `/api/kita/uebersicht` und VOR dem
 * Anlegen der eigenen Kinder.
 */
export async function tageslaufAbwarten(prisma, customerId, heute) {
  for (let versuch = 0; versuch < 120; versuch++) {
    const stand = await prisma.orgSettings.findUnique({ where: { customerId }, select: { kitaAufgeraeumtAm: true } })
    if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) return true
    await new Promise(fertig => setTimeout(fertig, 250))
  }
  return false
}
