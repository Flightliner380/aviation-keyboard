import { computed } from 'vue'
import type { AviationKeyDef, AviationSuggestion } from '../types/aviation-keyboard'
import {
  deleteBackward,
  insertText,
  pressEnter,
  replaceTokenBeforeCursor,
  replaceValue,
} from '../utils/aviation-input-handler'
import { resolveKeyChar } from '../utils/aviation-keyboard-layouts'
import { getInputRule, isCharAllowed, normalizeValue } from '../utils/aviation-input-rules'
import { useAviationKeyboard } from './useAviationKeyboard'

/** Verbindet Tastendrücke und Vorschläge mit dem aktiven Eingabefeld. */
export function useAviationInput() {
  const { activeField, shift, page, pressShift, syncFieldState, close, confirmAsIs } =
    useAviationKeyboard()

  const rule = computed(() => (activeField.value ? getInputRule(activeField.value.type) : null))

  /** Mixed-Modus: Umschalt-Status; Uppercase-Modus: immer groß. */
  const isUpper = computed(() => {
    const r = rule.value
    if (!r) return false
    return r.keyboardMode === 'uppercase' || shift.value !== 'off'
  })

  function keyChar(def: AviationKeyDef): string {
    return resolveKeyChar(def, isUpper.value)
  }

  function isKeyDisabled(def: AviationKeyDef): boolean {
    const r = rule.value
    if (!r) return true
    if (def.action === 'char' || def.action === 'space') {
      return !isCharAllowed(r, keyChar(def))
    }
    if (def.action === 'shift') return r.keyboardMode === 'uppercase'
    return false
  }

  /** Stellt den Fokus wieder her (z. B. nach Bedienung per Screenreader). */
  function ensureFocus(el: HTMLElement): void {
    if (document.activeElement !== el) el.focus({ preventScroll: true })
  }

  function pressKey(def: AviationKeyDef): void {
    const field = activeField.value
    const r = rule.value
    if (!field || !r) return
    const el = field.element
    if (!el.isConnected) return
    ensureFocus(el)

    switch (def.action) {
      case 'char':
      case 'space': {
        if (isKeyDisabled(def)) return
        if (insertText(el, keyChar(def), r) && shift.value === 'once') shift.value = 'off'
        break
      }
      case 'backspace':
        deleteBackward(el)
        break
      case 'enter':
        if (pressEnter(el, r)) {
          close()
          return
        }
        break
      case 'shift':
        pressShift()
        break
      case 'page':
        if (def.value === 'letters' || def.value === 'numbers' || def.value === 'symbols') {
          page.value = def.value
        }
        break
    }
    syncFieldState()
  }

  function applySuggestion(suggestion: AviationSuggestion): void {
    const field = activeField.value
    const r = rule.value
    if (!field || !r) return
    ensureFocus(field.element)
    if (suggestion.kind === 'format') {
      replaceValue(field.element, normalizeValue(r, suggestion.value, field.element))
    } else if (suggestion.kind === 'asis') {
      const wanted = normalizeValue(r, suggestion.value, field.element)
      if (field.element.value !== wanted) replaceValue(field.element, wanted)
      confirmAsIs(field.element, field.element.value)
    } else {
      replaceTokenBeforeCursor(field.element, suggestion.value, r)
    }
    syncFieldState()
  }

  return { rule, isUpper, keyChar, isKeyDisabled, pressKey, applySuggestion }
}
