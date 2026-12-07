import type { AviationElement, AviationInputRule } from '../types/aviation-keyboard'
import { getEffectiveMaxLength, normalizeText } from './aviation-input-rules'

/**
 * Eingabeverarbeitung: arbeitet immer an Cursorposition bzw. Selektion und
 * überschreibt nie den gesamten Feldinhalt. Änderungen werden als echte
 * `input`-Events gemeldet, damit `v-model` (Vue/Vuetify) funktioniert.
 */

/** Setzt `value` über den nativen Setter, damit Frameworks die Änderung sicher erkennen. */
function setNativeValue(element: AviationElement, value: string): void {
  const proto =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  if (setter) setter.call(element, value)
  else element.value = value
}

function dispatchInput(element: AviationElement, inputType: string, data: string | null): void {
  let event: Event
  try {
    event = new InputEvent('input', { bubbles: true, inputType, data })
  } catch {
    event = new Event('input', { bubbles: true })
  }
  element.dispatchEvent(event)
}

export function dispatchChange(element: AviationElement): void {
  element.dispatchEvent(new Event('change', { bubbles: true }))
}

function getSelection(element: AviationElement): { start: number; end: number } {
  const length = element.value.length
  try {
    const start = element.selectionStart ?? length
    const end = element.selectionEnd ?? length
    return { start: Math.min(start, end), end: Math.max(start, end) }
  } catch {
    return { start: length, end: length }
  }
}

function setCaret(element: AviationElement, position: number): void {
  try {
    element.setSelectionRange(position, position)
  } catch {
    /* Eingabetyp unterstützt keine Selektion */
  }
}

/** Ersetzt [start, end) durch `text` und setzt den Cursor dahinter. */
function replaceRange(
  element: AviationElement,
  start: number,
  end: number,
  text: string,
  inputType: string,
): void {
  const value = element.value
  setNativeValue(element, value.slice(0, start) + text + value.slice(end))
  setCaret(element, start + text.length)
  dispatchInput(element, inputType, text || null)
}

/** Ersetzt den gesamten Wert (nur für Bereinigung beim Verlassen) und meldet ihn per `input`. */
export function replaceValue(element: AviationElement, value: string): void {
  setNativeValue(element, value)
  setCaret(element, value.length)
  dispatchInput(element, 'insertReplacementText', null)
}

/** Fügt Text an der Cursorposition ein bzw. ersetzt die Selektion. */
export function insertText(
  element: AviationElement,
  rawText: string,
  rule: AviationInputRule,
): boolean {
  const { start, end } = getSelection(element)
  let text = normalizeText(rule, rawText, element.tagName === 'TEXTAREA')
  if (!text) return false

  const max = getEffectiveMaxLength(rule, element)
  if (max !== null) {
    const remaining = max - (Array.from(element.value).length - Array.from(element.value.slice(start, end)).length)
    if (remaining <= 0) return false
    text = Array.from(text).slice(0, remaining).join('')
  }
  replaceRange(element, start, end, text, text === '\n' ? 'insertLineBreak' : 'insertText')
  return true
}

/** Löscht die Selektion oder das Zeichen vor dem Cursor. */
export function deleteBackward(element: AviationElement): boolean {
  const { start, end } = getSelection(element)
  if (start !== end) {
    replaceRange(element, start, end, '', 'deleteContentBackward')
    return true
  }
  if (start === 0) return false

  const value = element.value
  const prev = value.charCodeAt(start - 1)
  const isLowSurrogate = prev >= 0xdc00 && prev <= 0xdfff
  const from = isLowSurrogate && start >= 2 ? start - 2 : start - 1
  replaceRange(element, from, start, '', 'deleteContentBackward')
  return true
}

/** Zusammenhängende Zeichen [A-Za-z0-9-] direkt vor dem Cursor (Eingabe-Token). */
export function getTokenBeforeCursor(value: string, cursor: number): string {
  const match = /[A-Za-z0-9-]*$/.exec(value.slice(0, cursor))
  return match ? match[0] : ''
}

/**
 * Ersetzt das Token vor dem Cursor (bzw. die Selektion) durch den Vorschlag.
 * Wird für REG-Präfixe und TYPE-Autovervollständigung verwendet; es wird
 * kein zusätzlicher Leerraum eingefügt.
 */
export function replaceTokenBeforeCursor(
  element: AviationElement,
  rawText: string,
  rule: AviationInputRule,
): boolean {
  const { start, end } = getSelection(element)
  const text = normalizeText(rule, rawText)
  if (!text) return false

  const tokenLength = start === end ? getTokenBeforeCursor(element.value, start).length : 0
  const from = start - tokenLength

  const max = getEffectiveMaxLength(rule, element)
  if (max !== null) {
    const remainder = Array.from(element.value.slice(0, from) + element.value.slice(end)).length
    if (remainder + Array.from(text).length > max) return false
  }
  replaceRange(element, from, end, text, 'insertReplacementText')
  return true
}

/**
 * Enter: in Textareas Zeilenumbruch, in einzeiligen Feldern „Fertig“
 * (Enter-Tastenereignisse werden ausgelöst; `change` meldet die Tastatur beim Schließen).
 * Rückgabe `true`, wenn die Eingabe abgeschlossen ist (Tastatur kann schließen).
 */
export function pressEnter(element: AviationElement, rule: AviationInputRule): boolean {
  if (element instanceof HTMLTextAreaElement) {
    insertText(element, '\n', rule)
    return false
  }
  const init: KeyboardEventInit = { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }
  element.dispatchEvent(new KeyboardEvent('keydown', init))
  element.dispatchEvent(new KeyboardEvent('keyup', init))
  return true
}
