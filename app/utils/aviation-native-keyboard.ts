import type { AviationElement } from '../types/aviation-keyboard'
import { AviationFieldDetectionEngine } from './aviation-field-detection'

interface SavedState {
  inputMode: string | null
  readOnly: boolean
  fallback: boolean
}

/**
 * Unterdrückt die native Bildschirmtastatur für Aviation-Felder.
 *
 * Primär: `inputmode="none"` (kein pauschales `readonly`, Auswahl und Copy/Paste bleiben möglich).
 * Fallback: Browser ohne `inputMode`-Unterstützung – oder Browser, die `inputmode="none"`
 * ignorieren (erkannt über das Schrumpfen des Visual Viewports) – erhalten
 * vorübergehend `readonly`, solange das Feld aktiv ist.
 *
 * Alle Änderungen werden gemerkt und beim Verlassen/Deaktivieren vollständig zurückgesetzt.
 */
export class NativeKeyboardSuppressor {
  private readonly touched = new Map<AviationElement, SavedState>()

  static supportsInputModeNone(): boolean {
    return typeof document !== 'undefined' && 'inputMode' in document.createElement('input')
  }

  private prune(): void {
    for (const el of this.touched.keys()) {
      if (!el.isConnected) this.touched.delete(el)
    }
  }

  apply(element: AviationElement): void {
    this.prune()
    if (!this.touched.has(element)) {
      this.touched.set(element, {
        inputMode: element.getAttribute('inputmode'),
        readOnly: element.hasAttribute('readonly'),
        fallback: false,
      })
    }
    element.setAttribute('inputmode', 'none')
    if (!NativeKeyboardSuppressor.supportsInputModeNone()) this.engageReadonlyFallback(element)
  }

  isFallbackActive(element: AviationElement): boolean {
    return this.touched.get(element)?.fallback ?? false
  }

  /** Setzt vorübergehend `readonly` (nur als Fallback, nicht pauschal). */
  engageReadonlyFallback(element: AviationElement): void {
    const saved = this.touched.get(element)
    if (!saved || saved.fallback) return
    saved.fallback = true
    element.setAttribute('readonly', '')
    element.setAttribute(AviationFieldDetectionEngine.FALLBACK_ATTR, '')
  }

  restore(element: AviationElement): void {
    const saved = this.touched.get(element)
    if (!saved) return
    if (saved.inputMode === null) element.removeAttribute('inputmode')
    else element.setAttribute('inputmode', saved.inputMode)
    if (saved.fallback) {
      element.removeAttribute(AviationFieldDetectionEngine.FALLBACK_ATTR)
      if (!saved.readOnly) element.removeAttribute('readonly')
    }
    this.touched.delete(element)
  }

  restoreAll(): void {
    for (const el of Array.from(this.touched.keys())) this.restore(el)
  }
}
