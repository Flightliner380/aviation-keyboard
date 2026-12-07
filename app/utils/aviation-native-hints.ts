import type { AviationElement, AviationInputRule } from '../types/aviation-keyboard'

const HINT_ATTRIBUTES = ['autocorrect', 'autocapitalize', 'spellcheck', 'autocomplete'] as const

type SavedHints = Record<(typeof HINT_ATTRIBUTES)[number], string | null>

/**
 * Setzt für die Systemtastatur (iOS/Android) Eingabe-Hinweise, solange ein Aviation-Feld aktiv ist:
 * keine Autokorrektur, keine Rechtschreibprüfung, Großbuchstaben bei Großschreib-Feldern.
 * Browser und Tastaturen behandeln diese Attribute unterschiedlich; sie sind nur Hinweise.
 *
 * Bereits vorhandene Attribute des Projekts werden gemerkt und beim Verlassen wiederhergestellt.
 * `autocomplete` wird nur gesetzt, wenn das Feld keinen Wert hat (die Erkennung wertet es aus).
 */
export class NativeInputHints {
  private readonly touched = new Map<AviationElement, SavedHints>()

  private prune(): void {
    for (const el of this.touched.keys()) {
      if (!el.isConnected) this.touched.delete(el)
    }
  }

  apply(element: AviationElement, rule: AviationInputRule): void {
    this.prune()
    if (!this.touched.has(element)) {
      this.touched.set(element, {
        autocorrect: element.getAttribute('autocorrect'),
        autocapitalize: element.getAttribute('autocapitalize'),
        spellcheck: element.getAttribute('spellcheck'),
        autocomplete: element.getAttribute('autocomplete'),
      })
    }
    const saved = this.touched.get(element)
    element.setAttribute('autocorrect', 'off')
    element.setAttribute('spellcheck', 'false')
    element.setAttribute('autocapitalize', rule.uppercase ? 'characters' : 'none')
    if (saved?.autocomplete === null) element.setAttribute('autocomplete', 'off')
  }

  restore(element: AviationElement): void {
    const saved = this.touched.get(element)
    if (!saved) return
    for (const name of HINT_ATTRIBUTES) {
      const original = saved[name]
      if (original === null) element.removeAttribute(name)
      else element.setAttribute(name, original)
    }
    this.touched.delete(element)
  }

  restoreAll(): void {
    for (const el of Array.from(this.touched.keys())) this.restore(el)
  }
}
