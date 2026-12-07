import type {
  AviationElement,
  AviationFieldType,
  AviationInputRule,
} from '../types/aviation-keyboard'

const ALNUM = /^[A-Z0-9]$/
const REG_CHARS = /^[A-Z0-9 .+#-]$/
const AIRLINE_CHARS = /^[A-Z0-9@#-]$/

const RULES: Readonly<Record<AviationFieldType, AviationInputRule>> = {
  REG: {
    type: 'REG',
    uppercase: true,
    maxLength: null,
    allowedChar: REG_CHARS,
    keyboardMode: 'uppercase',
    digitRow: true,
    suggestions: true,
    collapseSpaces: true,
  },
  TYPE: {
    type: 'TYPE',
    uppercase: true,
    maxLength: 4,
    allowedChar: ALNUM,
    keyboardMode: 'uppercase',
    digitRow: true,
    suggestions: true,
    collapseSpaces: false,
  },
  AIRLINE_ICAO: {
    type: 'AIRLINE_ICAO',
    uppercase: true,
    maxLength: 6,
    allowedChar: AIRLINE_CHARS,
    keyboardMode: 'uppercase',
    digitRow: true,
    suggestions: false,
    collapseSpaces: false,
  },
  AIRLINE_IATA: {
    type: 'AIRLINE_IATA',
    uppercase: true,
    maxLength: 6,
    allowedChar: AIRLINE_CHARS,
    keyboardMode: 'uppercase',
    digitRow: true,
    suggestions: false,
    collapseSpaces: false,
  },
  UPPERCASE: {
    type: 'UPPERCASE',
    uppercase: true,
    maxLength: null,
    allowedChar: null,
    keyboardMode: 'uppercase',
    digitRow: false,
    suggestions: false,
    collapseSpaces: false,
  },
}

export function getInputRule(type: AviationFieldType): AviationInputRule {
  return RULES[type]
}

/** Effektive Maximallänge: Regel und `maxlength`-Attribut des Elements. */
export function getEffectiveMaxLength(
  rule: AviationInputRule,
  element?: AviationElement,
): number | null {
  const attr = element && element.maxLength > 0 ? element.maxLength : null
  if (rule.maxLength === null) return attr
  return attr === null ? rule.maxLength : Math.min(rule.maxLength, attr)
}

function applyCase(rule: AviationInputRule, text: string): string {
  return rule.uppercase ? text.toLocaleUpperCase('de') : text
}

export function isCharAllowed(rule: AviationInputRule, char: string): boolean {
  if (!rule.allowedChar) return true
  return rule.allowedChar.test(applyCase(rule, char))
}

/**
 * Normalisiert einzufügenden Text: Großschreibung, Zeichenfilter.
 * Zeilenumbrüche bleiben nur erhalten, wenn `allowNewline` gesetzt ist.
 */
export function normalizeText(
  rule: AviationInputRule,
  text: string,
  allowNewline = false,
): string {
  let out = ''
  for (const ch of applyCase(rule, text)) {
    if (ch === '\n') {
      if (allowNewline) out += ch
      continue
    }
    if (!rule.allowedChar || rule.allowedChar.test(ch)) out += ch
  }
  return out
}

/** Normalisiert einen kompletten Feldwert (z. B. nach Einfügen oder Hardware-Tastatur). */
export function normalizeValue(
  rule: AviationInputRule,
  value: string,
  element?: AviationElement,
): string {
  const multiline = element?.tagName === 'TEXTAREA'
  let normalized = normalizeText(rule, value, multiline)
  if (rule.collapseSpaces) normalized = normalized.replace(/ {2,}/g, ' ').replace(/^ /, '')
  const max = getEffectiveMaxLength(rule, element)
  return max === null ? normalized : Array.from(normalized).slice(0, max).join('')
}

/** Endgültige Bereinigung beim Verlassen des Feldes (z. B. abschließende Leerzeichen). */
export function finalizeValue(rule: AviationInputRule, value: string): string {
  return rule.collapseSpaces ? value.trim() : value
}
