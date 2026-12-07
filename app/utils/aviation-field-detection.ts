import {
  AVIATION_FIELD_TYPES,
  type AviationElement,
  type AviationField,
  type AviationFieldType,
} from '../types/aviation-keyboard'

/** Eingabetypen, für die die Aviation-Tastatur grundsätzlich in Frage kommt. */
const TEXT_INPUT_TYPES = new Set(['', 'text', 'search'])

/** Werte von `data-aviation`, die die Aviation-Tastatur ausdrücklich abschalten. */
const OPT_OUT_VALUES = new Set(['OFF', 'NONE', 'NATIVE'])

/**
 * Konservative Phrasen für die automatische Erkennung.
 * Es werden bewusst nur eindeutige Mehrwort-Phrasen verwendet – niemals
 * allgemeine Begriffe wie `text`, `input`, `search` oder `registration` allein.
 * UPPERCASE wird nie automatisch erkannt, nur über `data-aviation`.
 */
const AUTO_PHRASES: Readonly<Partial<Record<AviationFieldType, readonly string[]>>> = {
  REG: [
    'aircraft registration',
    'aircraft reg',
    'aviation registration',
    'aviation reg',
    'tail number',
  ],
  TYPE: ['aircraft type', 'aircraft icao', 'aviation type', 'icao type'],
  AIRLINE_ICAO: ['airline icao', 'icao airline'],
  AIRLINE_IATA: ['airline iata', 'iata airline'],
}

const AUTO_ATTRIBUTES = ['name', 'id', 'placeholder', 'aria-label', 'autocomplete'] as const

function isAviationFieldType(value: string): value is AviationFieldType {
  return (AVIATION_FIELD_TYPES as readonly string[]).includes(value)
}

function tokenize(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join(' ')
}

function matchPhrases(value: string | null): AviationFieldType[] {
  if (!value) return []
  const haystack = ` ${tokenize(value)} `
  const hits: AviationFieldType[] = []
  for (const [type, phrases] of Object.entries(AUTO_PHRASES) as [
    AviationFieldType,
    readonly string[],
  ][]) {
    if (phrases.some((p) => haystack.includes(` ${p} `))) hits.push(type)
  }
  return hits
}

/**
 * Zentrale Erkennung aller Aviation-Felder.
 *
 * Reihenfolge: `data-aviation` (explizit, hat immer Vorrang) →
 * konservative Phrasen in name, id, placeholder, aria-label, autocomplete, CSS-Klassen.
 * Alles andere ist "nicht erkannt" (`null`) und behält die native Tastatur.
 */
export class AviationFieldDetectionEngine {
  /** Markierung für Felder, die kurzzeitig vom Readonly-Fallback gesperrt wurden. */
  static readonly FALLBACK_ATTR = 'data-av-fallback'

  /**
   * Ermittelt das tatsächliche Input-/Textarea-Element.
   * Bei Vuetify ist das Event-Target häufig ein Wrapper (`.v-field`, `.v-input`).
   */
  resolveInputElement(target: EventTarget | null): AviationElement | null {
    if (!(target instanceof Element)) return null
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      return target
    }
    const wrapper = target.closest('.v-input')
    const inner = wrapper?.querySelector('input, textarea') ?? null
    return inner instanceof HTMLInputElement || inner instanceof HTMLTextAreaElement
      ? inner
      : null
  }

  /** Elemente, deren Attribute ausgewertet werden: Input selbst und Vuetify-Wurzel. */
  private attributeSources(element: AviationElement): Element[] {
    const root = element.closest('.v-input')
    return root && root !== element ? [element, root] : [element]
  }

  /** Explizites `data-aviation` (Input zuerst, dann Vuetify-Wurzel). */
  getExplicitValue(element: AviationElement): string | null {
    for (const source of this.attributeSources(element)) {
      const raw = source.getAttribute('data-aviation')
      if (raw !== null) return raw.trim().toUpperCase()
    }
    return null
  }

  private isEligible(element: AviationElement): boolean {
    if (!element.isConnected || element.disabled) return false
    if (element.readOnly && !element.hasAttribute(AviationFieldDetectionEngine.FALLBACK_ATTR)) {
      return false
    }
    if (element instanceof HTMLInputElement) {
      return TEXT_INPUT_TYPES.has(element.type)
    }
    return true
  }

  private detectAutomatically(element: AviationElement): AviationFieldType | null {
    const hits = new Set<AviationFieldType>()
    for (const source of this.attributeSources(element)) {
      for (const attr of AUTO_ATTRIBUTES) {
        matchPhrases(source.getAttribute(attr)).forEach((t) => hits.add(t))
      }
      for (const cls of Array.from(source.classList)) {
        matchPhrases(cls).forEach((t) => hits.add(t))
      }
    }
    // Nur eindeutige Treffer zählen – bei Mehrdeutigkeit bleibt die native Tastatur.
    return hits.size === 1 ? (hits.values().next().value ?? null) : null
  }

  /** Liefert den Aviation-Feldtyp oder `null` (= native Betriebssystem-Tastatur). */
  detect(element: AviationElement | null): AviationFieldType | null {
    if (!element || !this.isEligible(element)) return null

    const explicit = this.getExplicitValue(element)
    if (explicit !== null) {
      if (OPT_OUT_VALUES.has(explicit)) return null
      // Ungültiger expliziter Wert: nicht raten, native Tastatur behalten.
      return isAviationFieldType(explicit) ? explicit : null
    }
    return this.detectAutomatically(element)
  }

  createField(element: AviationElement | null): AviationField | null {
    if (!element) return null
    const type = this.detect(element)
    return type ? { element, type, value: element.value } : null
  }
}

export const aviationFieldDetectionEngine = new AviationFieldDetectionEngine()
