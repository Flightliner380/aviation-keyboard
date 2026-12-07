import type { RegistrationPrefix } from '../types/aviation-keyboard'

/**
 * Formatierung von Kennzeichen anhand der Präfix-Liste.
 *
 * Ein Listeneintrag mit Bindestrich (`D-`) heißt: Trennstrich einfügen.
 * Ein Eintrag ohne Bindestrich (`N`, `JA`) heißt: kein Trennstrich.
 */
export interface RegistrationFormatRule {
  /** Präfix ohne Bindestrich, Großbuchstaben. */
  base: string
  /** Trennstrich zwischen Präfix und Rest einfügen. */
  dash: boolean
}

/**
 * Baut die Regeln aus der Präfix-Liste. Bei mehreren Einträgen mit gleicher Basis
 * (z. B. `JA` und `JA-`) gilt der erste. Längere Präfixe stehen vorn (längster Treffer gewinnt).
 */
export function buildFormatRules(prefixes: readonly RegistrationPrefix[]): RegistrationFormatRule[] {
  const seen = new Set<string>()
  const rules: RegistrationFormatRule[] = []
  for (const { prefix } of prefixes) {
    const dash = prefix.endsWith('-')
    const base = (dash ? prefix.slice(0, -1) : prefix).trim().toUpperCase()
    if (!base || !/^[A-Z0-9]+$/.test(base) || seen.has(base)) continue
    seen.add(base)
    rules.push({ base, dash })
  }
  return rules.sort((a, b) => b.base.length - a.base.length)
}

/**
 * Liefert das formatierte Kennzeichen oder `null`, wenn nichts zu ändern ist.
 *
 * - Enthält der Wert ein Zeichen außer `A–Z 0–9` (z. B. `-`, `.`, `+`, `#`, Leerzeichen),
 *   bleibt er unverändert (z. B. `T.12-12`, `D-AIAS`).
 * - Es zählt der längste passende Präfix; dahinter muss mindestens ein Zeichen folgen.
 * - Ohne passenden Präfix wird nichts geändert.
 */
export function formatRegistration(
  value: string,
  rules: readonly RegistrationFormatRule[],
): string | null {
  const upper = value.trim().toUpperCase()
  if (!upper || /[^A-Z0-9]/.test(upper)) return null
  for (const rule of rules) {
    if (upper.length > rule.base.length && upper.startsWith(rule.base)) {
      const formatted = rule.base + (rule.dash ? '-' : '') + upper.slice(rule.base.length)
      return formatted === value ? null : formatted
    }
  }
  return null
}
