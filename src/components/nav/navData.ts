import type { Role } from '@/lib/types'
import {
  IcoDashboard, IcoMitarbeiter, IcoDienstplanung, IcoZeitUrlaub, IcoFinanzen,
  IcoKIAnalyse, IcoEinstellungen, IcoStandorte, IcoHeute,
  IcoPersonalrisiko, IcoSupport, IcoMitarbeiterprofil, IcoNachrichten,
  IcoOKUNAssistent, IcoKita,
} from './OkunIcons'

export interface PanelItem {
  href: string
  label: string
  description?: string
  badge?: string
  isGold?: boolean
  icon?: string
}

export interface PanelSection {
  title?: string
  items: PanelItem[]
}

export interface DockItem {
  id: string
  label: string
  icon: React.FC<{ size?: number; className?: string }>
  href?: string
  panel?: { title: string; sections: PanelSection[] }
  isGold?: boolean
  badge?: string | number
}

// ── Employee ────────────────────────────────────────────────────
//
// §137 Vier Punkte statt neun.
//
// Am Telefon trägt eine untere Leiste vier, höchstens fünf Ziele. Vorher waren
// es fünf Symbole, hinter zweien davon Aufklapp-Menüs — also neun Wege, die
// erst ein zweiter Fingertipp sichtbar machte. Das ist eine Schreibtisch-
// Navigation im Telefonformat.
//
// Jetzt: was heute ansteht (Heute), der Plan, das Postfach, und alles über
// einen selbst. Die Aufklapp-Menüs sind weg — jeder Punkt führt direkt
// irgendwohin.
const employeeDock: DockItem[] = [
  { id: 'dashboard', label: 'Heute', icon: IcoHeute, href: '/employee' },
  {
    id: 'dienstplan', label: 'Plan', icon: IcoDienstplanung,
    panel: {
      title: 'Dienstplan',
      sections: [
        { items: [
          { href: '/employee/schedule',            label: 'Mein Dienstplan', description: 'Schichten und Woche',      icon: '📅' },
          { href: '/employee/schedule?tab=wishes', label: 'Wunschdienste',   description: 'Wünsche eintragen',        icon: '⭐' },
          { href: '/employee/substitutions',       label: 'Einspringen',     description: 'Anfragen und Tausch',      icon: '🔄' },
        ]},
      ],
    },
  },
  { id: 'nachrichten', label: 'Nachrichten', icon: IcoNachrichten, href: '/employee/nachrichten' },
  { id: 'ich', label: 'Ich', icon: IcoMitarbeiterprofil, href: '/employee/ich' },
]

// ── Admin (Standortleitung) ──────────────────────────────────────
const adminDock: DockItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: IcoDashboard, href: '/admin' },
  { id: 'mitarbeiter', label: 'Mitarbeiter', icon: IcoMitarbeiter, href: '/admin/employees' },
  {
    // §106 Von sieben Menuepunkten auf vier. Zusammengelegt wurde, was
    // dieselbe Frage beantwortet: Urlaub, Jahresplanung und Dienstwuensche
    // liegen jetzt auf einer Seite.
    //
    // Die goldenen "KI"-Marken sind weg: die Dienstplanung rechnet mit einem
    // Solver, und aus der Vertretung wurde die KI bewusst entfernt. Ein
    // Abzeichen, das etwas verspricht, was nicht stattfindet, ist schaedlich.
    id: 'dienstplan', label: 'Dienstplanung', icon: IcoDienstplanung,
    panel: {
      title: 'Dienstplanung',
      sections: [
        { items: [
          { href: '/admin/schedule',       label: 'Dienstplan',       description: 'Wochenplanung erstellen und veröffentlichen', icon: '🗓' },
          { href: '/admin/calendar',       label: 'Kalender',         description: 'Monatsübersicht',                            icon: '📅' },
          { href: '/admin/urlaub',         label: 'Urlaub & Wünsche', description: 'Anträge, Jahresplanung, Dienstwünsche',      icon: '🌴' },
          { href: '/admin/substitutions',  label: 'Vertretungen',     description: 'Ausfälle und Einspringen',                   icon: '🔄' },
        ]},
      ],
    },
  },
  { id: 'zeit', label: 'Zeiterfassung', icon: IcoZeitUrlaub, href: '/admin/time-tracking' },
  { id: 'nachrichten', label: 'Nachrichten', icon: IcoNachrichten, href: '/admin/nachrichten' },
  {
    // §106 Fuenf Analyseseiten auf denselben Daten wurden eine Seite mit
    // Umschaltung. Der Workforce Score gehoert fachlich zum Team und steht
    // deshalb daneben, nicht darin.
    id: 'auswertung', label: 'Auswertungen', icon: IcoKIAnalyse,
    panel: {
      title: 'Auswertungen',
      sections: [
        { items: [
          { href: '/admin/auswertungen',    label: 'Team & Kennzahlen', description: 'Analyse, Verteilung, Risiko, Trends', icon: '📊' },
          { href: '/admin/workforce-score', label: 'Workforce Score',   description: 'Punkte und Stufen des Teams',         icon: '⚡' },
          { href: '/admin/reports',         label: 'Berichte & Export', description: 'Daten exportieren',                   icon: '📤' },
        ]},
      ],
    },
  },
  {
    id: 'einstellungen', label: 'Einstellungen', icon: IcoEinstellungen,
    panel: {
      title: 'Einstellungen',
      sections: [
        { items: [
          /*
           * §244 Der Weg zu den Einstellungen selbst — er fehlte.
           *
           * Dieser Punkt heißt „Einstellungen" und listete Nachweise,
           * Recruiting, Aufgaben, Support und Funde. Wo man die Regel zur
           * Krankmeldung, die Urlaubsvorgaben oder die Hinweis-Adresse ändert,
           * stand nirgends. Gemerkt hat es niemand, weil nichts darauf zeigte
           * und die fehlende Seite still eine 404 war.
           */
          { href: '/admin/settings',  label: 'Standort-Einstellungen', description: 'Krankmeldung, Urlaubsvorgaben, Benachrichtigungen', icon: '⚙️' },
          { href: '/admin/nachweise', label: 'Nachweise & Fristen', description: 'Schulungen, Belehrungen, was wann abläuft',   icon: '🛡' },
          { href: '/admin/recruiting', label: 'Recruiting',     description: 'Stellen ausschreiben, Bewerber begleiten, Karriereseite', icon: '📣' },
          { href: '/admin/tasks',     label: 'Aufgabenkatalog',  description: 'To-dos und Checklisten für Dienste',             icon: '✅' },
          { href: '/company/support', label: 'Support & Hilfe',  description: 'Hilfe & Kontakt',                                icon: '💬' },
          { href: '/funde',           label: 'Funde melden',     description: 'Fehler und Verbesserungsvorschläge',             icon: '🔍' },
        ]},
      ],
    },
  },
  { id: 'assistent', label: 'OKUN Assistent', icon: IcoOKUNAssistent, href: '/admin/assistant', isGold: true },
]

const companyDock: DockItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: IcoDashboard, href: '/company' },
  {
    id: 'standorte', label: 'Standorte', icon: IcoStandorte,
    panel: {
      title: 'Standorte',
      sections: [
        { items: [
          { href: '/company/locations', label: 'Alle Standorte', description: 'Standort öffnen und alles dazu sehen', icon: '📍' },
          { href: '/company/bereiche',  label: 'Bereiche',       description: 'Organisationsstruktur & Bereichsleitung', icon: '🗂' },
        ]},
      ],
    },
  },
  { id: 'mitarbeiter', label: 'Mitarbeiter', icon: IcoMitarbeiter, href: '/company/employees' },
  { id: 'nachrichten', label: 'Nachrichten', icon: IcoNachrichten, href: '/company/nachrichten' },
  {
    id: 'finanzen', label: 'Finanzen', icon: IcoFinanzen,
    panel: {
      title: 'Finanzen & Abrechnung',
      sections: [
        { items: [
          { href: '/company/payroll',    label: 'Lohnabrechnung',   description: 'Abrechnungen aller Standorte', icon: '💰' },
          // §162 Pfaendung, bAV, Kurzarbeit und die Umlagesaetze liegen auf
          // einer eigenen Seite: Es sind Stammdaten statt Monatsarbeit — und
          // eine Pfaendung darf die Standortleitung nicht sehen, die
          // /company/payroll mitbenutzt.
          { href: '/company/lohnverwaltung', label: 'Pfändung, bAV & Umlagen', description: 'Was nicht in jede Abrechnung gehört', icon: '⚖️' },
          { href: '/company/surcharges', label: 'Zuschläge', description: 'Zuschläge, Prämien & Sonderzahlungen', icon: '⚡' },
        ]},
      ],
    },
  },
  {
    id: 'einstellungen', label: 'Einstellungen', icon: IcoEinstellungen,
    panel: {
      title: 'Einstellungen',
      sections: [
        { items: [
          { href: '/company/settings',    label: 'Unternehmenseinstellungen', description: 'Globale Konfiguration',                    icon: '⚙️' },
          { href: '/company/nachweise',   label: 'Nachweise & Fristen',      description: 'Pflichtnachweise, Vertragsfristen, Katalog', icon: '🛡' },
          { href: '/company/recruiting',   label: 'Recruiting',               description: 'Stellen, Bewerber, Karriereseite',          icon: '📣' },
          { href: '/company/datenschutz', label: 'Datenschutz',              description: 'Auskunft und Löschung nach DSGVO',         icon: '🔐' },
          { href: '/company/reports',     label: 'Berichte & Export',        description: 'Daten exportieren',                        icon: '📤' },
          { href: '/company/support',     label: 'Support & Hilfe',          description: 'Hilfe & Kontakt',                          icon: '💬' },
          { href: '/funde',               label: 'Funde melden',             description: 'Fehler und Verbesserungsvorschläge',       icon: '🔍' },
        ]},
      ],
    },
  },
]

// ── OKUN Platform ────────────────────────────────────────────────
const okunDock: DockItem[] = [
  { id: 'dashboard', label: 'Systemübersicht', icon: IcoDashboard, href: '/okun' },
  { id: 'kunden', label: 'Kunden', icon: IcoMitarbeiter, href: '/okun/customers' },
  {
    id: 'verwaltung', label: 'Verwaltung', icon: IcoEinstellungen,
    panel: {
      title: 'Plattform-Verwaltung',
      sections: [
        { items: [
          { href: '/okun/test-accounts', label: 'Testzugänge', description: 'Demo-Konten verwalten', icon: '🔑' },
          { href: '/okun/invitations',   label: 'Einladungen', description: 'Zugänge versenden',      icon: '✉️' },
        ]},
      ],
    },
  },
  { id: 'support', label: 'Support',        icon: IcoSupport,         href: '/okun/support' },
  { id: 'funde',   label: 'Funde',           icon: IcoPersonalrisiko,  href: '/funde' },
]

/*
 * §302 Die Menüpunkte der Kita-Edition.
 *
 * Sie stehen nur bei Kunden, die die Edition haben — ein Pflegeheim hat mit
 * „Gruppe" und „Kinder" nichts anzufangen. Das ist Ordnung im Menü, KEINE
 * Sperre: Die sitzt an jeder Schnittstelle (`kita/zugang.ts`). Wer die
 * Adresse von Hand eintippt, sieht eine Seite, die ihm sagt, dass die
 * Edition nicht freigeschaltet ist — und bekommt von der Schnittstelle 403.
 *
 * Bei der Fachkraft ist „Gruppe" der fünfte Punkt der unteren Leiste (§137:
 * vier, höchstens fünf). Er steht an zweiter Stelle, gleich nach „Heute":
 * In der Bringzeit ist es der Punkt, den sie am häufigsten braucht.
 */
const KITA_FACHKRAFT: DockItem =
  { id: 'gruppe', label: 'Gruppe', icon: IcoKita, href: '/employee/gruppe' }
const KITA_LEITUNG: DockItem =
  { id: 'kita', label: 'Kinder', icon: IcoKita, href: '/admin/kita' }
const KITA_TRAEGER: DockItem =
  { id: 'kita', label: 'Kinder', icon: IcoKita, href: '/company/kita' }

/** Fügt einen Punkt hinter dem mit der Kennung `nach` ein. */
function einfuegen(dock: DockItem[], punkt: DockItem, nach: string): DockItem[] {
  const i = dock.findIndex(d => d.id === nach)
  return i < 0 ? [...dock, punkt] : [...dock.slice(0, i + 1), punkt, ...dock.slice(i + 1)]
}

export function getDockItems(role?: string, editionen?: { kita?: boolean }): DockItem[] {
  const kita = editionen?.kita === true
  switch (role as Role) {
    case 'employee': return kita ? einfuegen(employeeDock, KITA_FACHKRAFT, 'dashboard') : employeeDock
    case 'admin':    return kita ? einfuegen(adminDock, KITA_LEITUNG, 'mitarbeiter') : adminDock
    case 'company':  return kita ? einfuegen(companyDock, KITA_TRAEGER, 'mitarbeiter') : companyDock
    case 'okun':     return okunDock
    /*
     * §305 Eine Rolle, die hier nicht steht, bekommt KEINE Leiste. Vorher
     * fiel alles Unbekannte auf die der Standortleitung zurück — mit der
     * Rolle `sorgeberechtigt` hätten Eltern das Menü einer Leitung vor sich
     * gehabt. Die Seiten dahinter wären zu geblieben (die Schnittstellen
     * prüfen selbst), aber ein Menü, das nur in Sackgassen führt, ist auch
     * ein Fehler. Im Zweifel: nichts.
     */
    default:         return []
  }
}
