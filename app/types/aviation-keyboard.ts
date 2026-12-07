/**
 * Zentrale TypeScript-Definitionen der Aviation-Tastatur.
 * Alle Feldtypen, Einstellungen und Datenmodelle werden ausschließlich hier definiert.
 */

export const AVIATION_FIELD_TYPES = [
  'REG',
  'TYPE',
  'AIRLINE_ICAO',
  'AIRLINE_IATA',
  'UPPERCASE',
] as const

export type AviationFieldType = (typeof AVIATION_FIELD_TYPES)[number]

export type AviationKeyboardLanguage = 'de' | 'en'

export type AviationKeyboardLayout = 'QWERTZ' | 'QWERTY'

export type AviationKeyboardVisibility = 'auto' | 'always' | 'never'

export type AviationElement = HTMLInputElement | HTMLTextAreaElement

export interface AviationField {
  element: AviationElement
  type: AviationFieldType
  /** Feldwert zum Zeitpunkt der Aktivierung (dient der Erkennung von Änderungen). */
  value: string
}

/** Live-Zustand des aktiven Feldes (Wert und Cursor/Selektion). */
export interface AviationFieldState {
  value: string
  selectionStart: number
  selectionEnd: number
}

export interface AviationSettings {
  enabled: boolean
  language: AviationKeyboardLanguage
  layout: AviationKeyboardLayout
  /** Kennzeichen beim Verlassen des Feldes automatisch formatieren. */
  autoFormatReg: boolean
  /** Bildschirmtastatur: automatisch (Touch ja, Maus/Trackpad nein), immer, nie. */
  keyboardVisibility: AviationKeyboardVisibility
}

/* ------------------------------------------------------------------ */
/* Eingaberegeln                                                       */
/* ------------------------------------------------------------------ */

export type AviationKeyboardMode = 'uppercase' | 'mixed'

export interface AviationInputRule {
  type: AviationFieldType
  /** Alle Buchstaben automatisch in Großbuchstaben umwandeln. */
  uppercase: boolean
  /** Maximale Länge; `null` = unbegrenzt. */
  maxLength: number | null
  /** Zeichen-Whitelist (einzelnes Zeichen); `null` = alle Zeichen erlaubt. */
  allowedChar: RegExp | null
  /** Layout-Modus der Tastatur. */
  keyboardMode: AviationKeyboardMode
  /** Zusätzliche Zifferreihe über den Buchstaben. */
  digitRow: boolean
  /** Vorschlagszeile mit Daten/History. */
  suggestions: boolean
  /** Leerzeichen bereinigen: kein führendes/doppeltes (live), kein abschließendes (beim Verlassen). */
  collapseSpaces: boolean
}

/* ------------------------------------------------------------------ */
/* Tastaturlayout                                                      */
/* ------------------------------------------------------------------ */

export type AviationKeyboardPage = 'letters' | 'numbers' | 'symbols'

export type AviationShiftState = 'off' | 'once' | 'lock'

export type AviationKeyAction =
  | 'char'
  | 'space'
  | 'shift'
  | 'backspace'
  | 'enter'
  | 'page'

export interface AviationKeyDef {
  id: string
  action: AviationKeyAction
  /** Zeichen (Basis, kleingeschrieben) bei `char`, Zielseite bei `page`. */
  value?: string
  label: string
  /** Relative Breite innerhalb der Reihe. */
  width: number
  icon?: string
  ariaLabel?: string
  repeat?: boolean
}

export type AviationKeyRow = AviationKeyDef[]

export interface AviationLayoutOptions {
  layout: AviationKeyboardLayout
  mode: AviationKeyboardMode
  page: AviationKeyboardPage
  umlauts: boolean
  digitRow: boolean
  multiline: boolean
  language: AviationKeyboardLanguage
}

/* ------------------------------------------------------------------ */
/* Daten, Vorschläge, History                                          */
/* ------------------------------------------------------------------ */

export interface RegistrationPrefix {
  prefix: string
  country?: string
}

export interface AircraftTypeEntry {
  designator: string
  name?: string
}

export interface AviationSuggestion {
  value: string
  hint?: string
  fromHistory: boolean
  /** `format`: formatierter Gesamtwert, `asis`: Gesamtwert unverändert übernehmen. */
  kind?: 'format' | 'asis'
  /** Unsichtbare Beschriftung für Screenreader (Gesamtwert-Chips zeigen keinen Zusatztext). */
  ariaLabel?: string
}

export type AviationHistoryType = Extract<AviationFieldType, 'REG' | 'TYPE'>

export interface AviationHistoryEntry {
  key: string
  type: AviationHistoryType
  value: string
  count: number
  lastUsed: number
}
