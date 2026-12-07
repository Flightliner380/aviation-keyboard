import type { AviationFieldType, AviationKeyboardLanguage } from '../types/aviation-keyboard'

export interface AviationStrings {
  keyboard: string
  space: string
  backspace: string
  enter: string
  done: string
  shift: string
  numbers: string
  letters: string
  symbols: string
  close: string
  language: string
  layout: string
  noSuggestions: string
  /** Nur als unsichtbare Beschriftung (aria-label) der Gesamtwert-Chips. */
  formatHint: string
  asIsHint: string
  hints: Record<AviationFieldType, string>
  settings: {
    title: string
    enabled: string
    enabledHint: string
    language: string
    layout: string
    keyboardVisibility: string
    visibilityAuto: string
    visibilityAlways: string
    visibilityNever: string
    visibilityHint: string
    autoFormatReg: string
    autoFormatRegHint: string
    clearHistory: string
    historyCleared: string
  }
}

const STRINGS: Record<AviationKeyboardLanguage, AviationStrings> = {
  de: {
    keyboard: 'Aviation-Tastatur',
    space: 'Leerzeichen',
    backspace: 'Löschen',
    enter: 'Zeilenumbruch',
    done: 'Fertig',
    shift: 'Umschalten',
    numbers: 'Zahlen',
    letters: 'Buchstaben',
    symbols: 'Sonderzeichen',
    close: 'Tastatur schließen',
    language: 'Sprache wechseln',
    layout: 'Layout wechseln',
    noSuggestions: 'Keine Vorschläge',
    formatHint: 'Formatieren',
    asIsHint: 'wie getippt',
    hints: {
      REG: 'Registrierung – Präfix wählen',
      TYPE: 'ICAO-Flugzeugtyp',
      AIRLINE_ICAO: 'Airline ICAO – max. 6 Zeichen',
      AIRLINE_IATA: 'Airline IATA – max. 6 Zeichen',
      UPPERCASE: 'GROSSBUCHSTABEN',
    },
    settings: {
      title: 'Aviation-Tastatur',
      enabled: 'Aviation-Tastatur aktiv',
      enabledHint: 'Aus: alle Felder nutzen die native Tastatur.',
      language: 'Sprache',
      layout: 'Layout',
      keyboardVisibility: 'Bildschirmtastatur',
      visibilityAuto: 'Automatisch',
      visibilityAlways: 'Immer',
      visibilityNever: 'Nur Vorschläge',
      visibilityHint:
        'Automatisch: eigene Tasten nur auf Touch-Geräten. „Nur Vorschläge“ nutzt die Systemtastatur; Regeln und Vorschläge gelten in allen Modi.',
      autoFormatReg: 'Kennzeichen automatisch formatieren',
      autoFormatRegHint: 'Beim Verlassen des Feldes, z. B. daias → D-AIAS.',
      clearHistory: 'Eingabehistorie löschen',
      historyCleared: 'Historie gelöscht',
    },
  },
  en: {
    keyboard: 'Aviation keyboard',
    space: 'Space',
    backspace: 'Delete',
    enter: 'New line',
    done: 'Done',
    shift: 'Shift',
    numbers: 'Numbers',
    letters: 'Letters',
    symbols: 'Symbols',
    close: 'Close keyboard',
    language: 'Switch language',
    layout: 'Switch layout',
    noSuggestions: 'No suggestions',
    formatHint: 'Format',
    asIsHint: 'as typed',
    hints: {
      REG: 'Registration – pick a prefix',
      TYPE: 'ICAO aircraft type',
      AIRLINE_ICAO: 'Airline ICAO – max. 6 characters',
      AIRLINE_IATA: 'Airline IATA – max. 6 characters',
      UPPERCASE: 'UPPERCASE',
    },
    settings: {
      title: 'Aviation keyboard',
      enabled: 'Aviation keyboard enabled',
      enabledHint: 'Off: all fields use the native keyboard.',
      language: 'Language',
      layout: 'Layout',
      keyboardVisibility: 'On-screen keyboard',
      visibilityAuto: 'Automatic',
      visibilityAlways: 'Always',
      visibilityNever: 'Suggestions only',
      visibilityHint:
        'Automatic: own keys on touch devices only. “Suggestions only” uses the system keyboard; rules and suggestions apply in all modes.',
      autoFormatReg: 'Format registrations automatically',
      autoFormatRegHint: 'When leaving the field, e.g. daias → D-AIAS.',
      clearHistory: 'Clear input history',
      historyCleared: 'History cleared',
    },
  },
}

export function getStrings(language: AviationKeyboardLanguage): AviationStrings {
  return STRINGS[language]
}
