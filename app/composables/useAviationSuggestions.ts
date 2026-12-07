import { computed } from 'vue'
import type { AviationHistoryType, AviationSuggestion } from '../types/aviation-keyboard'
import { getTokenBeforeCursor } from '../utils/aviation-input-handler'
import { getStrings } from '../utils/aviation-keyboard-i18n'
import { formatRegistration } from '../utils/aviation-registration-format'
import { findKnownPrefix, useAviationData } from './useAviationData'
import { useAviationHistory } from './useAviationHistory'
import { useAviationKeyboard } from './useAviationKeyboard'
import { useAviationSettings } from './useAviationSettings'

const MAX_SUGGESTIONS = 15

export function useAviationSuggestions() {
  const { activeField, fieldState, isConfirmedAsIs } = useAviationKeyboard()
  const history = useAviationHistory()
  const { settings } = useAviationSettings()
  const { prefixes, aircraftTypes, formatRules } = useAviationData()

  void history.load()

  /** Reihenfolge: häufig/zuletzt verwendet zuerst, danach Datenreihenfolge. */
  function rankHistory(type: AviationHistoryType): Map<string, number> {
    const sorted = [...history.getEntries(type)].sort(
      (a, b) => b.count - a.count || b.lastUsed - a.lastUsed,
    )
    return new Map(sorted.map((e, i) => [e.value, i]))
  }

  const suggestions = computed<AviationSuggestion[]>(() => {
    const field = activeField.value
    if (!field) return []
    // Abhängigkeiten für Reaktivität
    const value = fieldState.value
    const cursor = fieldState.selectionEnd
    void history.entries.value

    const query = getTokenBeforeCursor(value, cursor).toUpperCase()

    if (field.type === 'REG') {
      const ranks = rankHistory('REG')
      const list = prefixes.value
        .filter((p) => !query || p.prefix.startsWith(query))
        .map<AviationSuggestion>((p) => ({
          value: p.prefix,
          hint: p.country,
          fromHistory: ranks.has(p.prefix),
        }))
        .sort((a, b) => (ranks.get(a.value) ?? Infinity) - (ranks.get(b.value) ?? Infinity))
        .slice(0, MAX_SUGGESTIONS)

      // Gesamtwert-Vorschläge stehen vorn: formatiert (DAIAS → D-AIAS) und „wie getippt“ (DAIAS).
      // „Wie getippt“ erscheint nur, wenn die Formatierung abweicht und der Wert nicht schon bestätigt ist.
      const formatted = formatRegistration(value, formatRules.value)
      if (formatted) {
        const strings = getStrings(settings.language)
        const whole: AviationSuggestion[] = [
          {
            value: formatted,
            fromHistory: false,
            kind: 'format',
            ariaLabel: `${strings.formatHint}: ${formatted}`,
          },
        ]
        const asTyped = value.trim().toUpperCase()
        if (asTyped && !isConfirmedAsIs(field.element, asTyped)) {
          whole.push({
            value: asTyped,
            fromHistory: false,
            kind: 'asis',
            ariaLabel: `${strings.asIsHint}: ${asTyped}`,
          })
        }
        list.unshift(...whole)
      }
      return list
    }

    if (field.type === 'TYPE') {
      const ranks = rankHistory('TYPE')
      const lower = query.toLowerCase()
      const scored = aircraftTypes.value
        .map((t) => {
          const startsWith = !query || t.designator.startsWith(query)
          const contains =
            t.designator.includes(query) || (t.name?.toLowerCase().includes(lower) ?? false)
          return { t, startsWith, contains }
        })
        .filter((x) => x.startsWith || x.contains)
      scored.sort(
        (a, b) =>
          Number(b.startsWith) - Number(a.startsWith) ||
          (ranks.get(a.t.designator) ?? Infinity) - (ranks.get(b.t.designator) ?? Infinity),
      )
      return scored.slice(0, MAX_SUGGESTIONS).map<AviationSuggestion>(({ t }) => ({
        value: t.designator,
        hint: t.name,
        fromHistory: ranks.has(t.designator),
      }))
    }
    return []
  })

  /** Erfasst den Feldwert in der Historie (REG: bekanntes Präfix, TYPE: Designator). */
  async function commitFieldValue(type: AviationHistoryType | string, value: string): Promise<void> {
    const clean = value.trim().toUpperCase()
    if (!clean) return
    if (type === 'REG') {
      const prefix = findKnownPrefix(clean, prefixes.value)
      if (prefix) await history.record('REG', prefix)
    } else if (type === 'TYPE' && /^[A-Z0-9]{2,4}$/.test(clean)) {
      await history.record('TYPE', clean)
    }
  }

  return { suggestions, commitFieldValue, history }
}
