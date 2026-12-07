import { computed, effectScope, reactive, ref, shallowRef, watch, type EffectScope } from 'vue'
import type {
  AviationElement,
  AviationField,
  AviationFieldState,
  AviationFieldType,
  AviationKeyboardPage,
  AviationShiftState,
} from '../types/aviation-keyboard'
import { aviationFieldDetectionEngine as engine } from '../utils/aviation-field-detection'
import { finalizeValue, getInputRule, normalizeValue } from '../utils/aviation-input-rules'
import { dispatchChange, replaceValue } from '../utils/aviation-input-handler'
import { NativeKeyboardSuppressor } from '../utils/aviation-native-keyboard'
import { NativeInputHints } from '../utils/aviation-native-hints'
import { formatRegistration } from '../utils/aviation-registration-format'
import { useAviationData } from './useAviationData'
import { useAviationSettings } from './useAviationSettings'

/**
 * Zentrale Verwaltung der Aviation-Tastatur (Singleton):
 * Fokus-/Feld-Erkennung, aktives Feld, Tastatur-Zustand und Lifecycle.
 * Alle Listener werden genau einmal registriert und in `uninstall()` entfernt.
 */

const KEYBOARD_ROOT_ATTR = 'data-aviation-keyboard-root'
/** Anteil, um den der Visual Viewport schrumpfen darf, bevor die native Tastatur angenommen wird. */
const NATIVE_KEYBOARD_VIEWPORT_DROP = 120

const activeField = shallowRef<AviationField | null>(null)
const fieldState = reactive<AviationFieldState>({ value: '', selectionStart: 0, selectionEnd: 0 })
const page = shallowRef<AviationKeyboardPage>('letters')
const shift = shallowRef<AviationShiftState>('off')

/** Primärer Zeiger ist Maus/Trackpad (Desktop). Im Modus „auto“ werden dann keine Tasten gezeigt. */
const finePointer = ref(false)

/** Tasten der Bildschirmtastatur anzeigen (Einstellung + Zeigergerät). */
const showKeys = computed(() => {
  const mode = useAviationSettings().settings.keyboardVisibility
  return mode === 'always' || (mode === 'auto' && !finePointer.value)
})

/**
 * „Wie getippt“ bestätigte Kennzeichen: Der bestätigte Wert wird beim Verlassen nicht automatisch
 * formatiert. Ändert der Nutzer den Wert, gilt die Bestätigung nicht mehr.
 */
const confirmedAsIs = new WeakMap<AviationElement, string>()
const confirmVersion = ref(0)

function isConfirmedAsIs(el: AviationElement, value: string): boolean {
  void confirmVersion.value
  return confirmedAsIs.get(el) === value
}

function forgetConfirmedAsIs(el: AviationElement): void {
  confirmedAsIs.delete(el)
  confirmVersion.value++
}

function confirmAsIs(el: AviationElement, value: string): void {
  confirmedAsIs.set(el, value)
  confirmVersion.value++
}

const suppressor = new NativeKeyboardSuppressor()
const hints = new NativeInputHints()

/** Eigene Tasten: `inputmode="none"`. Systemtastatur: Eingabe-Hinweise (keine Autokorrektur usw.). */
function configureField(el: AviationElement, type: AviationFieldType | null): void {
  if (type && showKeys.value) {
    hints.restore(el)
    suppressor.apply(el)
  } else if (type) {
    suppressor.restore(el)
    hints.apply(el, getInputRule(type))
  } else {
    suppressor.restore(el)
    hints.restore(el)
  }
}
let teardown: (() => void) | null = null
let lastShiftTap = 0

function syncFieldState(): void {
  const field = activeField.value
  if (!field) return
  const el = field.element
  fieldState.value = el.value
  try {
    fieldState.selectionStart = el.selectionStart ?? el.value.length
    fieldState.selectionEnd = el.selectionEnd ?? el.value.length
  } catch {
    fieldState.selectionStart = fieldState.selectionEnd = el.value.length
  }
}

function resetKeyboardState(): void {
  page.value = 'letters'
  shift.value = 'off'
  lastShiftTap = 0
}

/** Schließt das aktive Feld: meldet `change`, stellt die native Konfiguration wieder her. */
function deactivate(blur = false): void {
  const field = activeField.value
  if (!field) return
  activeField.value = null
  const rule = getInputRule(field.type)
  let cleaned = finalizeValue(rule, field.element.value)
  if (
    field.type === 'REG' &&
    useAviationSettings().settings.autoFormatReg &&
    !isConfirmedAsIs(field.element, cleaned)
  ) {
    const formatted = formatRegistration(cleaned, useAviationData().formatRules.value)
    if (formatted) cleaned = normalizeValue(rule, formatted, field.element)
  }
  if (cleaned !== field.element.value) replaceValue(field.element, cleaned)
  if (field.element.value !== field.value) dispatchChange(field.element)
  suppressor.restore(field.element)
  hints.restore(field.element)
  if (blur && document.activeElement === field.element) field.element.blur()
}

function scrollIntoViewSoon(el: AviationElement, timers: Set<number>): void {
  const id = window.setTimeout(() => {
    timers.delete(id)
    if (activeField.value?.element === el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, 220)
  timers.add(id)
}

function install(): () => void {
  if (teardown) return teardown
  if (typeof document === 'undefined') return () => {}

  const { settings } = useAviationSettings()
  const timers = new Set<number>()
  let scope: EffectScope | null = effectScope(true)
  let observer: MutationObserver | null = null
  let composing = false
  let ignoreViewport = false

  const isInsideKeyboard = (node: EventTarget | null): boolean =>
    node instanceof Element && node.closest(`[${KEYBOARD_ROOT_ATTR}]`) !== null

  function startObserver(): void {
    if (observer) return
    observer = new MutationObserver(() => {
      const field = activeField.value
      if (field && !field.element.isConnected) deactivate()
      if (!activeField.value) stopObserver()
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }

  function stopObserver(): void {
    observer?.disconnect()
    observer = null
  }

  function activate(el: AviationElement): void {
    if (!settings.enabled) return
    const type = engine.detect(el)
    if (!type) {
      configureField(el, null)
      if (activeField.value?.element === el) deactivate()
      return
    }
    if (activeField.value?.element === el && activeField.value.type === type) return

    deactivate()
    // Tasten sichtbar: `inputmode="none"`. Sonst bleibt die Systemtastatur frei (mit Eingabe-Hinweisen).
    configureField(el, type)
    activeField.value = { element: el, type, value: el.value }
    resetKeyboardState()
    syncFieldState()
    startObserver()
    scrollIntoViewSoon(el, timers)
  }

  /** Setzt `inputmode` bereits vor dem Fokus (iOS wertet es beim Fokussieren aus). */
  const onPointerDown = (event: PointerEvent): void => {
    const el = engine.resolveInputElement(event.target)
    if (!el || isInsideKeyboard(el)) return
    configureField(el, settings.enabled ? engine.detect(el) : null)
  }

  const onFocusIn = (event: FocusEvent): void => {
    const el = engine.resolveInputElement(event.target)
    if (el) activate(el)
  }

  const onFocusOut = (): void => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      const current = document.activeElement
      if (isInsideKeyboard(current)) return
      const next = engine.resolveInputElement(current)
      if (next && engine.detect(next)) return // folgt über focusin
      deactivate()
    }, 60)
    timers.add(id)
  }

  /**
   * Erzwingt die Eingaberegeln auch bei Hardware-Tastatur oder Einfügen.
   * Läuft in der Capture-Phase, also bevor Vue/Vuetify den Wert liest.
   */
  const onInput = (event: Event): void => {
    const field = activeField.value
    if (!field || event.target !== field.element || composing) {
      return
    }
    const el = field.element
    const rule = getInputRule(field.type)
    const normalized = normalizeValue(rule, el.value, el)
    if (normalized !== el.value) {
      let caret = el.value.length
      try {
        caret = el.selectionStart ?? caret
      } catch {
        /* ignorieren */
      }
      const nextCaret = normalizeValue(rule, el.value.slice(0, caret), el).length
      el.value = normalized
      try {
        el.setSelectionRange(nextCaret, nextCaret)
      } catch {
        /* ignorieren */
      }
    }
    // Jede Änderung des Wertes hebt die Bestätigung „wie getippt“ auf (auch Rücktippen auf denselben Wert).
    if (confirmedAsIs.has(el) && confirmedAsIs.get(el) !== el.value) forgetConfirmedAsIs(el)
    syncFieldState()
  }

  const onCompositionStart = (): void => {
    composing = true
  }
  const onCompositionEnd = (event: Event): void => {
    composing = false
    onInput(event)
  }

  const onSelectionChange = (): void => syncFieldState()

  /** Fallback: schrumpft der Viewport, obwohl `inputmode="none"` gesetzt ist, → readonly. */
  const onViewportResize = (): void => {
    const field = activeField.value
    const vv = window.visualViewport
    if (!field || !vv || ignoreViewport || !showKeys.value) return
    if (window.innerHeight - vv.height < NATIVE_KEYBOARD_VIEWPORT_DROP) return
    if (suppressor.isFallbackActive(field.element)) return

    ignoreViewport = true
    suppressor.engageReadonlyFallback(field.element)
    field.element.blur()
    field.element.focus({ preventScroll: true })
    const id = window.setTimeout(() => {
      timers.delete(id)
      ignoreViewport = false
    }, 500)
    timers.add(id)
  }

  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('focusout', onFocusOut, true)
  document.addEventListener('input', onInput, true)
  document.addEventListener('compositionstart', onCompositionStart, true)
  document.addEventListener('compositionend', onCompositionEnd, true)
  document.addEventListener('selectionchange', onSelectionChange)
  window.visualViewport?.addEventListener('resize', onViewportResize)

  const pointerQuery = window.matchMedia('(pointer: fine) and (hover: hover)')
  const onPointerQueryChange = (): void => {
    finePointer.value = pointerQuery.matches
  }
  onPointerQueryChange()
  pointerQuery.addEventListener('change', onPointerQueryChange)

  scope.run(() => {
    watch(showKeys, (show) => {
      const field = activeField.value
      if (!field) return
      configureField(field.element, field.type)
    })
    watch(
      () => settings.enabled,
      (enabled) => {
        if (!enabled) {
          deactivate()
          suppressor.restoreAll()
          hints.restoreAll()
        } else {
          const current = engine.resolveInputElement(document.activeElement)
          if (current) activate(current)
        }
      },
    )
  })

  // Bereits fokussiertes Feld beim Start übernehmen (z. B. autofocus).
  const initial = engine.resolveInputElement(document.activeElement)
  if (initial) activate(initial)

  teardown = () => {
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('focusin', onFocusIn, true)
    document.removeEventListener('focusout', onFocusOut, true)
    document.removeEventListener('input', onInput, true)
    document.removeEventListener('compositionstart', onCompositionStart, true)
    document.removeEventListener('compositionend', onCompositionEnd, true)
    document.removeEventListener('selectionchange', onSelectionChange)
    window.visualViewport?.removeEventListener('resize', onViewportResize)
    pointerQuery.removeEventListener('change', onPointerQueryChange)
    timers.forEach((id) => window.clearTimeout(id))
    timers.clear()
    stopObserver()
    scope?.stop()
    scope = null
    deactivate()
    suppressor.restoreAll()
    hints.restoreAll()
    teardown = null
  }
  return teardown
}

export function useAviationKeyboard() {
  const { settings } = useAviationSettings()

  const visible = computed(() => settings.enabled && activeField.value !== null)

  function pressShift(): void {
    const now = Date.now()
    if (shift.value === 'lock') shift.value = 'off'
    else if (shift.value === 'once' && now - lastShiftTap < 400) shift.value = 'lock'
    else shift.value = shift.value === 'once' ? 'off' : 'once'
    lastShiftTap = now
  }

  /** Schließt die Tastatur und entfernt den Fokus vom Feld. */
  function close(): void {
    deactivate(true)
  }

  return {
    install,
    uninstall: () => teardown?.(),
    activeField,
    fieldState,
    visible,
    showKeys,
    isConfirmedAsIs,
    confirmAsIs,
    page,
    shift,
    pressShift,
    syncFieldState,
    resetKeyboardState,
    close,
    keyboardRootAttr: KEYBOARD_ROOT_ATTR,
  }
}
